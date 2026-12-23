package com.tricordarr

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioRecord
import android.media.AudioTrack
import android.media.MediaRecorder
import android.os.Build
import android.util.Log
import java.util.concurrent.LinkedBlockingQueue
import kotlin.concurrent.thread

/**
 * Owns the microphone capture and playback streams for a KrakenTalk call, along with the audio
 * focus, audio mode and output routing that have to move in step with them.
 *
 * A process-wide singleton rather than state on [AudioEngineModule], so that the call
 * notification's Hang Up action ([com.tricordarr.push.CallActionReceiver]) can release the
 * microphone without going through JS.
 *
 * Ordering matters. Audio focus and MODE_IN_COMMUNICATION are set up before the streams exist:
 * transient focus is what makes other apps pause instead of duck (#472), and changing the mode
 * under live streams forces a HAL restart that can drop the capture stream (#433). Teardown hands
 * the mode and focus back so interrupted media resumes.
 */
object CallAudioEngine {
  private const val TAG = "CallAudioEngine"

  // Audio configuration matching server requirements.
  private const val SAMPLE_RATE = 16000
  private const val CHANNEL_CONFIG = AudioFormat.CHANNEL_IN_MONO
  private const val AUDIO_FORMAT = AudioFormat.ENCODING_PCM_16BIT
  private const val AMPLIFICATION_FACTOR = 4.0f
  private const val THREAD_JOIN_TIMEOUT_MS = 500L

  // Bounds how far playback can fall behind the far end. Senders use packets of roughly 100ms.
  private const val MAX_QUEUED_PACKETS = 10

  // Guards the stream handles. start() and stop() can run on different threads, including a
  // broadcast receiver.
  private val lock = Any()
  private var audioRecord: AudioRecord? = null
  private var audioTrack: AudioTrack? = null
  private var recordingThread: Thread? = null
  private var playbackThread: Thread? = null

  // Far-end packets waiting to be played. Only the playback thread writes to the track.
  private val playbackQueue = LinkedBlockingQueue<ShortArray>(MAX_QUEUED_PACKETS)
  private var focusRequest: AudioFocusRequest? = null

  @Volatile private var isRunning = false
  @Volatile private var isMuted = false
  @Volatile private var speakerOn = false

  /** Set by [AudioEngineModule] to forward captured microphone samples to JavaScript. */
  @Volatile var onAudioData: ((IntArray) -> Unit)? = null

  private fun audioManager(context: Context) = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  /**
   * Acquires transient focus for the call. AUDIOFOCUS_GAIN_TRANSIENT sends whatever is playing a
   * transient loss, so a well-behaved media app pauses and resumes once focus is abandoned.
   * Permanent AUDIOFOCUS_GAIN would stop it for good.
   */
  private fun acquireAudioFocus(manager: AudioManager): Boolean {
    val granted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build(),
        )
        .setOnAudioFocusChangeListener { change -> Log.d(TAG, "Audio focus changed: $change") }
        .build()
      focusRequest = request
      manager.requestAudioFocus(request)
    } else {
      @Suppress("DEPRECATION")
      manager.requestAudioFocus(null, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
    }
    return granted == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
  }

  /** Gives focus back so the media the call interrupted can resume. */
  private fun releaseAudioFocus(manager: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focusRequest?.let { manager.abandonAudioFocusRequest(it) }
    } else {
      @Suppress("DEPRECATION")
      manager.abandonAudioFocus(null)
    }
    focusRequest = null
  }

  /**
   * Routes call audio to the speakerphone, or back to the default communication device (the
   * earpiece, or a connected headset). Does not touch the audio mode: that is set once in [start],
   * and changing it under live streams is what used to drop the stream on a toggle.
   */
  fun setSpeakerOn(context: Context, enabled: Boolean) {
    speakerOn = enabled
    if (!isRunning) {
      // Remembered and applied by start(). Routing before MODE_IN_COMMUNICATION has no effect.
      return
    }
    applyRoute(audioManager(context))
  }

  private fun applyRoute(manager: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      if (speakerOn) {
        val speaker = manager.availableCommunicationDevices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
        if (speaker == null || !manager.setCommunicationDevice(speaker)) {
          Log.w(TAG, "Could not route to the built-in speaker")
        }
      } else {
        manager.clearCommunicationDevice()
      }
    } else {
      @Suppress("DEPRECATION")
      manager.isSpeakerphoneOn = speakerOn
    }
    Log.d(TAG, "Speaker mode: $speakerOn")
  }

  /** Stops sending captured microphone samples upstream without tearing down the stream. */
  fun setMuted(muted: Boolean) {
    isMuted = muted
    Log.d(TAG, "Microphone ${if (muted) "muted" else "unmuted"}")
  }

  /**
   * Queues decoded far-end samples for playback, dropping the oldest packet when playback has fallen
   * behind. Never blocks, because this runs on the JS thread.
   */
  fun playAudio(samples: ShortArray) {
    if (!isRunning) {
      return
    }
    while (!playbackQueue.offer(samples)) {
      playbackQueue.poll()
      Log.w(TAG, "Playback queue full, dropped a packet")
    }
  }

  /**
   * Writes queued packets to the track until interrupted. The writes block so that a packet larger
   * than the track's buffer is played whole: a non-blocking write discards whatever doesn't fit.
   */
  private fun playAudioLoop(track: AudioTrack) {
    try {
      while (!Thread.currentThread().isInterrupted) {
        val samples = playbackQueue.take()
        val written = track.write(samples, 0, samples.size)
        if (written < 0) {
          Log.w(TAG, "AudioTrack.write returned $written")
          break
        }
      }
    } catch (e: InterruptedException) {
      // stop() interrupts the wait for the next packet.
    }
  }

  /** Sets up focus and routing, then starts capture and playback. A second call is a no-op. */
  fun start(context: Context) {
    synchronized(lock) {
      if (isRunning) {
        Log.d(TAG, "Already running")
        return
      }

      val manager = audioManager(context)
      manager.mode = AudioManager.MODE_IN_COMMUNICATION
      if (!acquireAudioFocus(manager)) {
        // Not fatal. The user asked for a call and gets one, even if another app keeps focus.
        Log.w(TAG, "Proceeding without audio focus")
      }

      try {
        val minBufferSize = AudioRecord.getMinBufferSize(SAMPLE_RATE, CHANNEL_CONFIG, AUDIO_FORMAT)
        if (minBufferSize == AudioRecord.ERROR || minBufferSize == AudioRecord.ERROR_BAD_VALUE) {
          throw IllegalStateException("Invalid buffer size")
        }
        val bufferSize = minBufferSize * 2

        val record = AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION, SAMPLE_RATE, CHANNEL_CONFIG, AUDIO_FORMAT, bufferSize)
        if (record.state != AudioRecord.STATE_INITIALIZED) {
          record.release()
          throw IllegalStateException("Failed to initialize AudioRecord")
        }

        val track = AudioTrack(
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build(),
          AudioFormat.Builder()
            .setSampleRate(SAMPLE_RATE)
            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
            .setEncoding(AUDIO_FORMAT)
            .build(),
          AudioTrack.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_OUT_MONO, AUDIO_FORMAT),
          AudioTrack.MODE_STREAM,
          AudioManager.AUDIO_SESSION_ID_GENERATE,
        )
        if (track.state != AudioTrack.STATE_INITIALIZED) {
          track.release()
          record.release()
          throw IllegalStateException("Failed to initialize AudioTrack")
        }

        record.startRecording()
        track.play()
        audioRecord = record
        audioTrack = track
        isRunning = true
        applyRoute(manager)

        playbackQueue.clear()
        playbackThread = thread(start = true, name = "KrakenTalkPlayback") { playAudioLoop(track) }
        recordingThread = thread(start = true, name = "KrakenTalkCapture") { captureAudioLoop(record, bufferSize) }
        Log.d(TAG, "Started successfully at ${SAMPLE_RATE}Hz")
      } catch (e: Exception) {
        // Leave nothing half set up: a leaked MODE_IN_COMMUNICATION breaks audio for other apps.
        restoreSystemAudio(manager)
        throw e
      }
    }
  }

  /**
   * Stops capture and playback and hands focus and the audio mode back to the system. Safe to call
   * when nothing is running.
   */
  fun stop(context: Context) {
    val captureThread: Thread?
    val record: AudioRecord?
    val trackThread: Thread?
    val track: AudioTrack?
    synchronized(lock) {
      if (!isRunning) {
        return
      }
      isRunning = false
      captureThread = recordingThread
      recordingThread = null
      record = audioRecord
      audioRecord = null
      trackThread = playbackThread
      playbackThread = null
      track = audioTrack
      audioTrack = null
    }

    // pause() unblocks a pending write() and interrupt() a wait for the next packet. As with capture
    // below, release only once the thread using the stream has finished.
    trackThread?.interrupt()
    track?.let { runCatching { it.pause() } }
    trackThread?.join(THREAD_JOIN_TIMEOUT_MS)
    track?.let {
      runCatching { it.stop() }
      it.release()
    }
    playbackQueue.clear()

    // AudioRecord.stop() unblocks a pending read(). Release only once the capture thread has
    // finished with the record: releasing it under a read is a native crash.
    record?.let { runCatching { it.stop() } }
    captureThread?.join(THREAD_JOIN_TIMEOUT_MS)
    record?.release()

    synchronized(lock) {
      // A new call may have started while the capture thread was being joined.
      if (!isRunning) {
        restoreSystemAudio(audioManager(context))
      }
    }
    Log.d(TAG, "Stopped")
  }

  /**
   * Clears the route and mode and abandons focus. MODE_NORMAL is set outright rather than restoring
   * a saved mode: an earlier build leaked MODE_IN_COMMUNICATION past the end of a call, and a
   * save/restore would read that leak as the mode to go back to.
   */
  private fun restoreSystemAudio(manager: AudioManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      manager.clearCommunicationDevice()
    } else {
      @Suppress("DEPRECATION")
      manager.isSpeakerphoneOn = false
    }
    speakerOn = false
    isMuted = false
    manager.mode = AudioManager.MODE_NORMAL
    releaseAudioFocus(manager)
  }

  /** Reads the microphone on its own thread until [stop], amplifying and forwarding each buffer. */
  private fun captureAudioLoop(record: AudioRecord, bufferSize: Int) {
    val buffer = ShortArray(bufferSize)
    while (isRunning) {
      val readResult = try {
        record.read(buffer, 0, bufferSize)
      } catch (e: Exception) {
        Log.e(TAG, "Error in capture loop", e)
        break
      }
      if (readResult > 0 && !isMuted && isRunning) {
        val amplified = IntArray(readResult) { i ->
          (buffer[i].toFloat() * AMPLIFICATION_FACTOR).coerceIn(-32768f, 32767f).toInt()
        }
        onAudioData?.invoke(amplified)
      } else if (readResult < 0) {
        Log.w(TAG, "AudioRecord.read returned $readResult")
        break
      }
    }
  }
}
