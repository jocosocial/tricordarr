import * as SplashScreen from 'expo-splash-screen';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('Splash.ts');

/** How long a startup may hold the splash before the user is shown whatever the app has drawn. */
const SPLASH_TIME_LIMIT_MS = 10_000;

let timeLimit: ReturnType<typeof setTimeout> | undefined;

/**
 * Keeps the launch splash up until `hideSplash()` is called. Without this it goes away when React Native first draws,
 * which is before there is a screen to show. Call it once, before the app renders.
 *
 * The time limit is for a startup that hangs. It can't help if JavaScript never runs at all.
 */
export const holdSplash = () => {
  SplashScreen.preventAutoHideAsync().catch(error => logger.error('Failed to hold the splash screen:', error));
  timeLimit = setTimeout(() => {
    logger.warn('Startup passed the splash time limit.');
    hideSplash();
  }, SPLASH_TIME_LIMIT_MS);
};

/**
 * Reveals the app by removing the launch splash. Call it once there is something worth showing: the first screen, or an
 * error screen that replaces it. Every way startup can end needs a call, or the user waits for the time limit.
 *
 * It never throws, because error screens depend on it. Calling it again does nothing. If hiding fails, the time limit
 * stays in place to try once more.
 */
export const hideSplash = () => {
  try {
    SplashScreen.hide();
    clearTimeout(timeLimit);
  } catch (error) {
    logger.error('Failed to hide the splash screen:', error);
  }
};
