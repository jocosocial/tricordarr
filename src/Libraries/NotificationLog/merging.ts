import {NotificationLogDataHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {RETENTION_DAYS} from '#src/Libraries/NotificationLog/parsing';
import type {NotificationLogEntry} from '#src/Libraries/NotificationLog/types';
import type {NotificationLogData} from '#src/Structs/ControllerStructs';

// Pure logic that merges the device's local notification log with the server's, kept free of expo and React imports
// so it can be unit tested directly (see parsing.ts).

/**
 * How a row relates to the other log:
 * - `matched`: both the device and the server have it.
 * - `missed`: the server logged it inside the span this device was recording, but the device never received it.
 * - `serverHistory`: the server logged it before this device was recording, so the device had no chance to see it.
 * - `notOnServer`: the device received it with a server ID, but the server's log has no such entry.
 * - `localOnly`: only the device has it, and the server's log could not be expected to (another account's event, no
 *   server ID, or older than the server pages loaded so far).
 */
export type NotificationLogStatus = 'matched' | 'missed' | 'serverHistory' | 'notOnServer' | 'localOnly';

/** The statuses worth drawing attention to, as the filter menu offers them. */
export type NotificationLogStatusFilter = 'missed' | 'notOnServer';

/**
 * One row of the merged notification log: a local entry, a server entry, or both for the same event.
 */
export interface NotificationLogItem {
  /// Stable list key: the server ID when there is one, otherwise the local entry's identity.
  key: string;
  timestamp: Date;
  type: NotificationLogEntry['type'];
  contentID: string;
  info: string;
  local?: NotificationLogEntry;
  server?: NotificationLogData;
  status: NotificationLogStatus;
}

const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Whether a local entry belongs to the active account. Entries from older builds carry no account and are taken to be the
 * active account's, as the list row does.
 */
const isCurrentAccount = (entry: NotificationLogEntry, currentAccountID: string | undefined): boolean =>
  entry.accountID === undefined || entry.accountID === currentAccountID;

/**
 * The moment from which this device can be said to have been recording the active account's events: the latest of the
 * retention cutoff, the last clear, and the oldest local entry of the account. Undefined when the account has no local
 * entries, since nothing then shows the device was listening at all.
 */
export const getCoverageStart = (
  local: NotificationLogEntry[],
  currentAccountID: string | undefined,
  clearedAt: number | undefined,
  now: number,
): number | undefined => {
  let oldest: number | undefined;
  for (const entry of local) {
    if (!isCurrentAccount(entry, currentAccountID)) {
      continue;
    }
    const time = entry.timestamp.getTime();
    if (oldest === undefined || time < oldest) {
      oldest = time;
    }
  }
  if (oldest === undefined) {
    return undefined;
  }
  return Math.max(now - RETENTION_MS, clearedAt ?? 0, oldest);
};

/** Context for `mergeNotificationLog` beyond the two logs themselves. */
export interface NotificationLogMergeOptions {
  currentAccountID: string | undefined;
  /// Epoch milliseconds of the last local clear, if any.
  clearedAt?: number;
  /// Epoch milliseconds when the server pages were last fetched. A local event newer than this may simply not have
  /// reached the loaded pages yet, so it is never flagged `notOnServer`. Undefined when nothing has been fetched.
  serverLoadedAt?: number;
  now?: number;
}

/**
 * Merges the local log with the loaded server pages into one newest-first list, marking each row's status. Server
 * entries are matched to local ones by the server's ID (`notificationID` in the socket payload). `serverItems` are the
 * newest pages loaded so far; local entries older than the oldest of them are never flagged `notOnServer`, since their
 * server page may simply not be loaded yet.
 */
export const mergeNotificationLog = (
  local: NotificationLogEntry[],
  serverItems: NotificationLogData[],
  {currentAccountID, clearedAt, serverLoadedAt, now = Date.now()}: NotificationLogMergeOptions,
): NotificationLogItem[] => {
  const coverageStart = getCoverageStart(local, currentAccountID, clearedAt, now);

  const serverByID = new Map<string, NotificationLogData>();
  let oldestServer: number | undefined;
  for (const item of serverItems) {
    serverByID.set(item.id, item);
    const time = new Date(item.createdAt).getTime();
    if (!isNaN(time) && (oldestServer === undefined || time < oldestServer)) {
      oldestServer = time;
    }
  }

  const items: NotificationLogItem[] = [];
  const matchedServerIDs = new Set<string>();

  local.forEach((entry, index) => {
    const own = isCurrentAccount(entry, currentAccountID);
    const server = own && entry.notificationID !== undefined ? serverByID.get(entry.notificationID) : undefined;
    let status: NotificationLogStatus = 'localOnly';
    if (server) {
      matchedServerIDs.add(server.id);
      status = 'matched';
    } else if (
      own &&
      entry.notificationID !== undefined &&
      oldestServer !== undefined &&
      serverLoadedAt !== undefined &&
      entry.timestamp.getTime() >= oldestServer &&
      entry.timestamp.getTime() <= serverLoadedAt
    ) {
      status = 'notOnServer';
    }
    items.push({
      key: server?.id ?? `local-${entry.accountID ?? ''}-${entry.timestamp.getTime()}-${index}`,
      timestamp: entry.timestamp,
      type: entry.type,
      contentID: entry.contentID,
      info: entry.info,
      local: entry,
      server,
      status,
    });
  });

  for (const server of serverItems) {
    if (matchedServerIDs.has(server.id)) {
      continue;
    }
    const timestamp = new Date(server.createdAt);
    const missed = coverageStart !== undefined && timestamp.getTime() >= coverageStart;
    items.push({
      key: server.id,
      timestamp,
      type: NotificationLogDataHelpers.getType(server),
      contentID: server.contentID,
      info: server.info,
      server,
      status: missed ? 'missed' : 'serverHistory',
    });
  }

  return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
};
