import {createLogger, flushLogs} from '#src/Libraries/Logger';

const logger = createLogger('ErrorHandlers.ts');

/** Render any thrown or rejected value as a log-friendly message and stack. */
const describeError = (error: unknown): {message: string; stack?: string} => {
  if (error instanceof Error) {
    return {message: error.message, stack: error.stack};
  }
  try {
    return {message: typeof error === 'string' ? error : JSON.stringify(error)};
  } catch {
    return {message: String(error)};
  }
};

/**
 * Log every uncaught JS exception (setTimeout callbacks, socket/event handlers, native-called
 * callbacks) to the app log file before React Native's own handler runs. Logging only: the previous
 * handler is called afterward, so red box in dev and fatal crash in release behave as before.
 * Logs are flushed immediately because a fatal error may kill the process before the buffer would.
 */
const installGlobalExceptionLogging = () => {
  const previousHandler = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    try {
      const {message, stack} = describeError(error);
      logger.error(`Uncaught JS exception (fatal: ${String(isFatal)}): ${message}`, stack);
      void flushLogs().catch(() => undefined);
    } catch {
      // Logging must never get in the way of the real handler.
    }
    previousHandler(error, isFatal);
  });
};

/**
 * Log unhandled promise rejections via Hermes' rejection tracker. React Native only enables the
 * tracker in __DEV__ (as LogBox warnings); here it runs in every build and replaces RN's dev
 * callbacks, so in dev the rejection shows up through logger.error instead of RN's own message.
 * Logging only.
 */
const installUnhandledRejectionLogging = () => {
  const hermes = (global as {HermesInternal?: {enablePromiseRejectionTracker?: (options: object) => void}})
    .HermesInternal;
  if (!hermes?.enablePromiseRejectionTracker) {
    logger.warn('Hermes promise rejection tracking is unavailable; unhandled rejections will not be logged.');
    return;
  }
  hermes.enablePromiseRejectionTracker({
    allRejections: true,
    onUnhandled: (id: number, rejection: unknown) => {
      const {message, stack} = describeError(rejection);
      logger.error(`Unhandled promise rejection (id: ${id}): ${message}`, stack);
      void flushLogs().catch(() => undefined);
    },
  });
};

/**
 * Logs an error caught by a React error boundary, with the component stack, and flushes the log
 * file so it survives if the app is killed right after. Shared by every boundary's `onError`.
 */
export const logBoundaryError = (error: Error, componentStack: string) => {
  logger.error(`Render error caught by boundary: ${error.message}`, error.stack, componentStack);
  void flushLogs().catch(() => undefined);
};

/** Install the uncaught-exception and unhandled-rejection loggers. Call once from index.js. */
export const installErrorLogging = () => {
  installGlobalExceptionLogging();
  installUnhandledRejectionLogging();
};
