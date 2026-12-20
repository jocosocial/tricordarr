import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useClockSkewMs} from '#src/Hooks/Time/useClockSkewMs';
import useDateTime from '#src/Libraries/DateTime';
import {shouldShowClockWarning} from '#src/Libraries/Time/ClockSkew';
import {deviceOffsetDiffersFromServer} from '#src/Libraries/Time/DeviceTime';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * Whether any timezone warning should be shown (Today card, header, etc.).
 *
 * - Pre-registration: never show (server/time not yet established).
 * - Show when the device timezone offset differs from the server, or when the
 *   developer option "Force Show Timezone Warning" is on.
 * - Never show when the user has enabled "Silence Timezone Warnings".
 * - Hide while `now` is before the "dismiss for today" snooze deadline.
 */
function shouldShowTimezoneWarning(params: {
  preRegistrationMode: boolean;
  deviceOffsetMismatch: boolean;
  forceShowTimezoneWarning: boolean;
  silenceTimezoneWarnings: boolean;
  snoozeUntil?: number;
  now: number;
}): boolean {
  return (
    !params.preRegistrationMode &&
    (params.deviceOffsetMismatch || params.forceShowTimezoneWarning) &&
    !params.silenceTimezoneWarnings &&
    !(params.snoozeUntil !== undefined && params.now < params.snoozeUntil)
  );
}

export interface UseTimeZoneWarningReturn {
  showTimeZoneWarning: boolean;
  /** Whether the device clock itself, as distinct from its zone, is wrong by more than a few minutes. */
  showClockWarning: boolean;
  /** Server time minus device time in milliseconds, when measured. */
  clockSkewMs?: number;
}

/**
 * Device vs server timezone, compared as UTC offsets in seconds east of UTC. The device's
 * offset comes from `getDeviceUtcOffsetSeconds`, not from `Date.getTimezoneOffset()`.
 */
export const useTimeZoneWarning = (): UseTimeZoneWarningReturn => {
  const {appConfig} = useConfig();
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {data: userNotificationData} = useUserNotificationDataQuery({
    enabled: oobeCompleted && !preRegistrationMode,
  });
  // Re-evaluate every minute so an expired snooze re-shows the warning without a restart.
  const now = useDateTime('minute');
  // The device's zone from the native side, read on each of those ticks (and on resume, which ticks it too) so a zone
  // change is seen without restarting the app. See DeviceTime.ts.
  const deviceOffsetMismatch =
    !!userNotificationData && deviceOffsetDiffersFromServer(userNotificationData.serverTimeOffset, now);
  const showTimeZoneWarning = shouldShowTimezoneWarning({
    preRegistrationMode,
    deviceOffsetMismatch,
    forceShowTimezoneWarning: appConfig.forceShowTimezoneWarning,
    silenceTimezoneWarnings: appConfig.silenceTimezoneWarnings,
    snoozeUntil: appConfig.timezoneWarningSnoozeUntil,
    now: now.getTime(),
  });
  const clockSkewMs = useClockSkewMs();
  const showClockWarning = shouldShowClockWarning({
    preRegistrationMode,
    clockSkewMs,
    silenceTimezoneWarnings: appConfig.silenceTimezoneWarnings,
    snoozeUntil: appConfig.timezoneWarningSnoozeUntil,
    now: now.getTime(),
  });
  return {showTimeZoneWarning, showClockWarning, clockSkewMs};
};
