import {createLogger} from '#src/Libraries/Logger';

import NativeTricordarrModule from '#specs/NativeTricordarrModule';

const logger = createLogger('Splash.ts');

/**
 * Reveals the app by removing the launch splash. Call it once there is something worth showing: the first screen, or an
 * error screen that replaces it. Every way startup can end needs a call, or the user waits for the native time limit.
 *
 * It never throws, because error screens depend on it.
 */
export const hideSplash = () => {
  try {
    NativeTricordarrModule.hideSplash();
  } catch (error) {
    logger.error('Failed to hide the splash screen:', error);
  }
};
