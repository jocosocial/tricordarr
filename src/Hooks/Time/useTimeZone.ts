import {useCallback, useMemo} from 'react';

import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {tzAtTime as shipTzAtTime, type ShipZones} from '#src/Libraries/Time/ShipTime';
import {useTimeZoneChangesQuery} from '#src/Queries/Admin/TimeZoneQueries';

/**
 * Hook for determining the ship's timezone at any given time.
 * Uses the server's authoritative timezone change schedule to determine
 * what timezone the ship was in at a specific time.
 *
 * The lookup itself is the pure `tzAtTime` in `Libraries/Time/ShipTime`; this hook only supplies the table and the port
 * zone. Everything it returns keeps the same identity until the table or the port zone changes, so it is safe in
 * dependency lists.
 *
 * Much of this came from Swiftarr.
 * https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Models/TimeZoneChange.swift
 *
 * @example
 * ```tsx
 * const {tzAtTime} = useTimeZone();
 * const timezone = tzAtTime(new Date('2025-03-05')); // Returns 'America/Puerto_Rico'
 * ```
 */
export const useTimeZone = () => {
  const {data} = useTimeZoneChangesQuery();
  const serverProfile = useServerProfile();
  const records = data?.records;
  const portTimeZoneID = serverProfile.portTimeZoneID;

  /** The zone table and port zone as one value, for the pure ship time functions (`resolveShipWallClock`). */
  const zones = useMemo<ShipZones>(() => ({records, portTimeZoneID}), [records, portTimeZoneID]);

  /**
   * Returns the TimeZone ID the ship will be in at the given Date, or the current time if no Date specified.
   *
   * @param time The time to check. Defaults to current time if not provided.
   * @returns The IANA timezone identifier (e.g., 'America/Puerto_Rico')
   */
  const tzAtTime = useCallback(
    (time?: Date): string => shipTzAtTime(records, portTimeZoneID, time ?? getCorrectedNow()),
    [records, portTimeZoneID],
  );

  return useMemo(() => ({tzAtTime, zones}), [tzAtTime, zones]);
};
