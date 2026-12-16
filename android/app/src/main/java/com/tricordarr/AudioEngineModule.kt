package com.tricordarr

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.tricordarr.nativemodule.NativeAudioEngineSpec

/**
 * Bridge between JavaScript and [CallAudioEngine], which owns the call's audio streams, focus and
 * routing. This module forwards the per-call controls and pumps captured samples up to JS.
 */
class AudioEngineModule(reactContext: ReactApplicationContext) :
    NativeAudioEngineSpec(reactContext) {

    override fun getName(): String = "AudioEngine"

    init {
        // Captured samples arrive on CallAudioEngine's capture thread.
        CallAudioEngine.onAudioData = { samples -> sendAudioData(samples) }
    }

    override fun start(promise: Promise) {
        try {
            CallAudioEngine.start(reactApplicationContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("START_ERROR", "Failed to start audio engine: ${e.message}", e)
        }
    }

    override fun stop(promise: Promise) {
        CallAudioEngine.stop(reactApplicationContext)
        promise.resolve(true)
    }

    override fun setMuted(muted: Boolean, promise: Promise) {
        CallAudioEngine.setMuted(muted)
        promise.resolve(true)
    }

    override fun setSpeakerOn(speakerOn: Boolean, promise: Promise) {
        try {
            CallAudioEngine.setSpeakerOn(reactApplicationContext, speakerOn)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SPEAKER_ERROR", "Failed to set speaker mode: ${e.message}", e)
        }
    }

    override fun playAudio(audioData: ReadableArray) {
        val samples = ShortArray(audioData.size()) { i -> audioData.getInt(i).toShort() }
        CallAudioEngine.playAudio(samples)
    }

    override fun addListener(eventName: String) {
        // Required by TurboModule spec for event support. No-op.
    }

    override fun removeListeners(count: Double) {
        // Required by TurboModule spec for event support. No-op.
    }

    /** Emits one buffer of captured microphone samples to JS as an `onAudioData` event. */
    private fun sendAudioData(samples: IntArray) {
        val params = Arguments.createMap()
        val array = Arguments.createArray()
        for (sample in samples) {
            array.pushInt(sample)
        }
        params.putArray("samples", array)

        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("onAudioData", params)
    }
}
