import {type AppConfig, type AppConfigPatch, applyAppConfigPatch, saveAppConfig} from '#src/Libraries/AppConfig';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('DeviceConfigStore.ts');

// Module-level so code outside React (the push providers) can wait for settings to land in storage
// before it reads them.
let writeQueue: Promise<void> = Promise.resolve();

/**
 * Resolves once every settings write queued so far has finished. Headless readers that run right
 * after a change wait here first.
 */
export const flushAppConfigWrites = (): Promise<void> => writeQueue;

/**
 * Holds the device-wide settings, shaped like SessionStore: a pure reduce, synchronous state, and
 * persistence queued behind earlier writes so they land in order.
 *
 * `update` applies a patch to the store's current value, not to a snapshot a component captured
 * at render, so two writes in one tick both land and a caller cannot write back a field it did not
 * name.
 */
export class DeviceConfigStore {
  private listeners = new Set<() => void>();

  constructor(private state: AppConfig) {}

  getState(): AppConfig {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Merge a patch into the current settings, persist, and notify listeners.
   */
  update(patch: AppConfigPatch): void {
    const prev = this.state;
    const next = applyAppConfigPatch(prev, patch);
    if (JSON.stringify(next) === JSON.stringify(prev)) {
      return;
    }
    this.state = next;
    writeQueue = writeQueue
      .then(() => saveAppConfig(next))
      .catch(error => logger.error('Failed to save device config:', error));
    this.listeners.forEach(listener => listener());
  }

  /**
   * Resolves once every write queued so far has finished.
   */
  flush(): Promise<void> {
    return flushAppConfigWrites();
  }
}
