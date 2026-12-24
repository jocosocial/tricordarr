/**
 * Jitter buffer for incoming call audio. The ship network stalls and then delivers in bursts, so a
 * cushion of audio is built up before playing, and a backlog is trimmed to keep the delay bounded.
 */

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('AudioJitterBuffer');

/** Matches the format in AudioCodec. */
const SAMPLES_PER_MS = 16;

const durationMs = (samples: Int16Array) => samples.length / SAMPLES_PER_MS;

/**
 * Holds packets until they're due. Packets are released at the rate they play, so the native queue
 * stays short and the delay is decided here, the same way on both platforms. Sizes are measured in
 * milliseconds of audio because packet lengths differ between senders.
 */
export class AudioJitterBuffer {
  private queue: Int16Array[] = [];
  private queuedMs = 0;
  private filling = true;
  /** When the audio already released will finish playing. */
  private playedUntil = 0;

  /**
   * @param targetMs Audio to collect before playing, at the start and after running dry
   * @param maxMs Most audio to hold. The oldest is dropped beyond this
   * @param leadMs How early to release a packet, to cover a late playback timer
   */
  constructor(
    private readonly targetMs: number = 200,
    private readonly maxMs: number = 600,
    private readonly leadMs: number = 60,
  ) {}

  /** Add a received packet. */
  enqueue(samples: Int16Array): void {
    this.queue.push(samples);
    this.queuedMs += durationMs(samples);

    while (this.queuedMs > this.maxMs && this.queue.length > 1) {
      const dropped = this.queue.shift()!;
      this.queuedMs -= durationMs(dropped);
      logger.warn(`Backlog, dropped ${durationMs(dropped)}ms of audio`);
    }
  }

  /**
   * The next packet to play, or null if none is due. Call this more often than every `leadMs`.
   * @param now Monotonic time in milliseconds
   */
  dequeue(now: number = performance.now()): Int16Array | null {
    if (this.queue.length === 0) {
      // Out of audio once the last packet has played out, not merely when the queue empties.
      if (now >= this.playedUntil) {
        this.filling = true;
      }
      return null;
    }

    if (this.filling) {
      if (this.queuedMs < this.targetMs) {
        return null;
      }
      this.filling = false;
    }

    if (this.playedUntil - now > this.leadMs) {
      return null;
    }

    const samples = this.queue.shift()!;
    this.queuedMs -= durationMs(samples);
    this.playedUntil = Math.max(now, this.playedUntil) + durationMs(samples);
    return samples;
  }

  /** Drop everything, ready for a new call. */
  clear(): void {
    this.queue = [];
    this.queuedMs = 0;
    this.filling = true;
    this.playedUntil = 0;
    logger.debug('Buffer cleared');
  }
}
