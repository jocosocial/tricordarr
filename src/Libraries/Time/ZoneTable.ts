import {timeAgo} from '#src/Libraries/DateTime';
import {type ShipZones, tzAtTime} from '#src/Libraries/Time/ShipTime';

/** The least time between refetches the app starts on its own because the table and the server disagree. */
export const ZONE_TABLE_REFETCH_MIN_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Whether the client's copy of the zone table puts the ship in a different zone, at the server's own "now", than the
 * server says it is in. That means an admin edited the table (or the copy is missing and the port zone is standing in)
 * and the copy is stale, which a refetch fixes. It compares zone IDs, so it needs the same name for the same zone.
 *
 * @param zones The client's zone table and port zone.
 * @param serverTimeZoneID `UserNotificationData.serverTimeZoneID`.
 * @param serverTimeISO `UserNotificationData.serverTime`, the instant the server computed that zone at.
 */
export const zoneTableDisagrees = (zones: ShipZones, serverTimeZoneID: string, serverTimeISO: string): boolean => {
  const serverNow = new Date(serverTimeISO);
  if (Number.isNaN(serverNow.getTime()) || !serverTimeZoneID) {
    return false;
  }
  return tzAtTime(zones.records, zones.portTimeZoneID, serverNow) !== serverTimeZoneID;
};

/**
 * Whether the app may start a refetch of the table on its own now. A disagreement that a fresh table does not fix (the
 * server names the zone differently) would otherwise refetch on every poll.
 *
 * @param lastAttemptMs Device time of the last such refetch, if any.
 * @param nowMs Device time now.
 */
export const mayRefetchZoneTable = (lastAttemptMs: number | undefined, nowMs: number): boolean =>
  lastAttemptMs === undefined || nowMs - lastAttemptMs >= ZONE_TABLE_REFETCH_MIN_INTERVAL_MS || nowMs < lastAttemptMs;

/**
 * When the zone table was fetched, in words ("5 minutes ago"). The fetch time is a device clock reading, so it is read
 * against the device clock (not the corrected now), and it never reads as the future: if the user set the clock back
 * since the fetch it says "just now".
 *
 * @param fetchedAtMs Device time the table was fetched (the query's `dataUpdatedAt`).
 * @param deviceNowMs The device clock now.
 */
export const describeZoneTableAge = (fetchedAtMs: number, deviceNowMs: number): string =>
  timeAgo.format(Math.min(fetchedAtMs, deviceNowMs), undefined, {now: deviceNowMs});
