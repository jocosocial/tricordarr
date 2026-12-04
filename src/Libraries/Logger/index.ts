import {Directory, File, Paths} from 'expo-file-system';
import {AppState} from 'react-native';
import {consoleTransport, logger as rnLogger} from 'react-native-logs';

import {getAppConfig} from '#src/Libraries/AppConfig';
import {LogBuffer} from '#src/Libraries/Logger/LogBuffer';
import {type LogEntry, type Logger, LogLevel} from '#src/Libraries/Logger/types';

// let currentLogLevel: LogLevel = __DEV__ ? LogLevel.DEBUG : LogLevel.WARN;
let currentLogLevel: LogLevel = LogLevel.DEBUG;
let logBuffer: LogBuffer | null = null;

// Log directory and file management
const LOG_DIR = new Directory(Paths.document, 'logs');
const LOG_RETENTION_DAYS = 7;

const getCurrentLogFile = (): File => {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
  return new File(LOG_DIR, `app-${dateStr}.log`);
};

const isLogFile = (item: Directory | File): item is File => {
  return item instanceof File && item.name.startsWith('app-') && item.name.endsWith('.log');
};

const listLogFiles = (): File[] => {
  if (!LOG_DIR.exists) {
    return [];
  }
  return LOG_DIR.list()
    .filter(isLogFile)
    .sort((a, b) => b.name.localeCompare(a.name));
};

// Create base logger with console transport
const config = {
  severity: currentLogLevel,
  transport: consoleTransport,
  transportOptions: {
    colors: {
      debug: 'grey' as const,
      info: 'blueBright' as const,
      warn: 'yellowBright' as const,
      error: 'redBright' as const,
    },
  },
  levels: {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
  },
  async: true,
  dateFormat: 'iso',
  printLevel: true,
  printDate: true,
  enabled: true,
};

export const rootLogger = rnLogger.createLogger(config);

const logInternalError = (message: string, error: unknown) => {
  rootLogger.error(`[Logger] ${message}`, error);
};

const formatErrorArg = (error: Error): string => {
  const header = `${error.name}: ${error.message}`;
  return error.stack ? `${header}\n${error.stack}` : header;
};

const stringifyObjectArg = (value: object): string => {
  try {
    return JSON.stringify(value);
  } catch (error) {
    if (error instanceof Error) {
      return `[UnserializableObject: ${error.message}]`;
    }
    return '[UnserializableObject]';
  }
};

const formatLogArg = (arg: unknown): string => {
  if (arg === null) return 'null';
  if (arg === undefined) return 'undefined';
  if (arg instanceof Error) return formatErrorArg(arg);

  if (typeof arg === 'string') return arg;
  if (typeof arg === 'number' || typeof arg === 'boolean' || typeof arg === 'bigint') {
    return String(arg);
  }
  if (typeof arg === 'symbol') return String(arg);
  if (typeof arg === 'function') {
    const functionName = (arg as Function).name || 'anonymous';
    return `[Function: ${functionName}]`;
  }

  if (arg instanceof Date) {
    return arg.toISOString();
  }

  return stringifyObjectArg(arg as object);
};

const formatLogArgs = (args: unknown[]): string => {
  if (args.length === 0) return '';
  return args.map(formatLogArg).join(' ');
};

const ensureLogDirectory = async (): Promise<void> => {
  try {
    if (!LOG_DIR.exists) {
      LOG_DIR.create({intermediates: true, idempotent: true});
    }
  } catch (error) {
    logInternalError('Failed to create log directory', error);
  }
};

const rotateLogFiles = async (): Promise<void> => {
  try {
    const now = Date.now();
    const maxAge = LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000; // milliseconds

    for (const file of listLogFiles()) {
      const info = file.info();
      if (!info.modificationTime) {
        continue;
      }
      if (now - info.modificationTime > maxAge) {
        file.delete();
      }
    }
  } catch (error) {
    logInternalError('Failed to rotate log files', error);
  }
};

const formatLogMessage = (level: string, tag: string, message: string, args: unknown[] = []): string => {
  const timestamp =
    new Date().toISOString().replace('T', ' ').split('.')[0] +
    '.' +
    new Date().getMilliseconds().toString().padStart(3, '0');
  const formattedArgs = formatLogArgs(args);
  const baseMessage = `[${timestamp}] [${level.toUpperCase()}] [${tag}] ${message}`;
  return formattedArgs.length > 0 ? `${baseMessage} ${formattedArgs}` : baseMessage;
};

// Initialize buffer
logBuffer = new LogBuffer(getCurrentLogFile, logInternalError);

// Initialize logging system
const initializeLogger = async () => {
  try {
    // Load config
    const appConfig = await getAppConfig();
    currentLogLevel = appConfig.logLevel;
    rootLogger.setSeverity(currentLogLevel);

    // Setup file system
    await ensureLogDirectory();
    await rotateLogFiles();

    // Setup AppState listener for background flushing
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background' || state === 'inactive') {
        void logBuffer?.flushNow();
      }
    });
    return () => subscription.remove();
  } catch (error) {
    logInternalError('Failed to initialize logger', error);
  }
};

// Auto-initialize
void initializeLogger();

// Logger factory function
export const createLogger = (tag: string): Logger => {
  return {
    debug: (message: string, ...args: any[]) => {
      const formattedMessage = formatLogMessage('debug', tag, message, args);
      rootLogger.debug(message, ...args);
      if (currentLogLevel === LogLevel.DEBUG) {
        logBuffer?.addLog(formattedMessage, LogLevel.DEBUG);
      }
    },
    info: (message: string, ...args: any[]) => {
      const formattedMessage = formatLogMessage('info', tag, message, args);
      rootLogger.info(message, ...args);
      if (currentLogLevel === LogLevel.DEBUG || currentLogLevel === LogLevel.INFO) {
        logBuffer?.addLog(formattedMessage, LogLevel.INFO);
      }
    },
    warn: (message: string, ...args: any[]) => {
      const formattedMessage = formatLogMessage('warn', tag, message, args);
      rootLogger.warn(message, ...args);
      if (currentLogLevel !== LogLevel.ERROR) {
        logBuffer?.addLog(formattedMessage, LogLevel.WARN);
      }
    },
    error: (message: string, ...args: any[]) => {
      const formattedMessage = formatLogMessage('error', tag, message, args);
      rootLogger.error(message, ...args);
      logBuffer?.addLog(formattedMessage, LogLevel.ERROR);
    },
  };
};

// Update log level dynamically
export const setLogLevel = (level: LogLevel) => {
  currentLogLevel = level;
  rootLogger.setSeverity(level);
};

// Export log management functions
export const getLogDirectory = (): string => LOG_DIR.uri;

export {getCurrentLogFile};

export const getAllLogFiles = async (): Promise<string[]> => {
  try {
    return listLogFiles().map(file => file.uri);
  } catch (error) {
    logInternalError('Failed to list log files', error);
    return [];
  }
};

export const clearAllLogs = async (): Promise<void> => {
  try {
    // Flush buffer first
    await logBuffer?.flushNow();

    for (const file of listLogFiles()) {
      file.delete();
    }
  } catch (error) {
    logInternalError('Failed to clear logs', error);
    throw error;
  }
};

export const getLogFileInfo = async (): Promise<{
  path: string;
  size: string;
  lastModified: string;
} | null> => {
  try {
    const logFile = getCurrentLogFile();

    if (!logFile.exists) {
      return null;
    }

    const info = logFile.info();
    const sizeKB = ((info.size ?? 0) / 1024).toFixed(2);

    return {
      path: logFile.uri,
      size: `${sizeKB} KB`,
      lastModified: info.modificationTime ? new Date(info.modificationTime).toLocaleString() : '',
    };
  } catch (error) {
    logInternalError('Failed to get log file info', error);
    return null;
  }
};

export const flushLogs = async (): Promise<void> => {
  await logBuffer?.flushNow();
};

// Matches the format produced by formatLogMessage: [timestamp] [LEVEL] [tag] message
const LOG_LINE_PATTERN = /^\[(.+?)\] \[(\w+)\] \[(.+?)\] (.*)$/;

const parseLogLine = (line: string): LogEntry | null => {
  const match = LOG_LINE_PATTERN.exec(line);
  if (!match) {
    return null;
  }
  const [, timestampStr, level, tag, message] = match;
  const timestamp = new Date(timestampStr.replace(' ', 'T') + 'Z');
  if (isNaN(timestamp.getTime())) {
    return null;
  }
  return {
    timestamp,
    level: level.toLowerCase() as LogLevel,
    tag,
    message,
    raw: line,
  };
};

export const getLogEntries = async (): Promise<LogEntry[]> => {
  await logBuffer?.flushNow();

  const entries: LogEntry[] = [];
  for (const file of listLogFiles()) {
    if (!file.exists) {
      continue;
    }
    const text = await file.text();
    for (const line of text.split('\n')) {
      if (!line.trim()) {
        continue;
      }
      const entry = parseLogLine(line);
      if (entry) {
        entries.push(entry);
      }
    }
  }

  return entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};
