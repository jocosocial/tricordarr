import moment from 'moment-timezone';

import {ShipCode} from '#src/Enums/ShipCode';
import {getDayBoundaryHour} from '#src/Libraries/DateTime';
import type {ServerProfile} from '#src/Structs/SessionStructs';

/**
 * A server profile with every config field filled in, for reading. The stored ServerProfile stays
 * sparse so headless code can tell "the server has not told us" from "the server said so".
 */
export interface ResolvedServerProfile {
  cruiseStartDateStr: string;
  /** Midnight in the port time zone on cruiseStartDateStr. */
  cruiseStartDate: Date;
  cruiseLength: number;
  portTimeZoneID: string;
  /** The hour (0-23, ship time) a cruise day starts and ends. 3 when the server has not said. */
  dayBoundaryHour: number;
  schedBaseUrl: string;
  /**
   * Which ship's deck maps to fetch from /public/ship/<code>/. Hardcoded client-side for now;
   * should eventually come from the server via /client/settings.
   */
  shipCode: ShipCode;
  /** Hostnames the server says are also it (e.g. twitarr.com). Links to them are routed in-app. */
  canonicalHostnames: string[];
  wifiNetworkNames: string[];
}

/**
 * What a read sees for a server that has not reported a field. The cruise dates are from 2023.
 */
export const defaultServerProfileValues = {
  cruiseStartDateStr: '2023-04-05',
  cruiseLength: 8,
  portTimeZoneID: 'America/New_York',
  schedBaseUrl: '',
  shipCode: ShipCode.halNa,
  canonicalHostnames: ['twitarr.com'],
  wifiNetworkNames: [] as string[],
};

/**
 * The fields of a ServerProfile that a patch may change.
 */
export type ServerProfilePatch = Partial<Omit<ServerProfile, 'serverUrl' | 'updatedAt'>>;

/**
 * Midnight in the port time zone on the given date-only string. Timezone-safe, unlike building a
 * Date from the string directly.
 */
export const buildCruiseStartDateFromStr = (dateStr: string, portTimeZoneID: string): Date =>
  moment.tz(dateStr, 'YYYY-MM-DD', portTimeZoneID).toDate();

/**
 * Fill a (possibly missing or sparse) server profile with defaults for reading.
 */
export const resolveServerProfile = (profile?: Partial<ServerProfile> | null): ResolvedServerProfile => {
  const cruiseStartDateStr = profile?.cruiseStartDateStr ?? defaultServerProfileValues.cruiseStartDateStr;
  const portTimeZoneID = profile?.portTimeZoneID ?? defaultServerProfileValues.portTimeZoneID;
  return {
    cruiseStartDateStr,
    cruiseStartDate: buildCruiseStartDateFromStr(cruiseStartDateStr, portTimeZoneID),
    cruiseLength: profile?.cruiseLength ?? defaultServerProfileValues.cruiseLength,
    portTimeZoneID,
    dayBoundaryHour: getDayBoundaryHour(profile?.dayBoundaryHour),
    schedBaseUrl: profile?.schedBaseUrl ?? defaultServerProfileValues.schedBaseUrl,
    shipCode: profile?.shipCode ?? defaultServerProfileValues.shipCode,
    canonicalHostnames: profile?.canonicalHostnames ?? defaultServerProfileValues.canonicalHostnames,
    wifiNetworkNames: profile?.wifiNetworkNames ?? defaultServerProfileValues.wifiNetworkNames,
  };
};
