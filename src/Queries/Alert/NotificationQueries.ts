import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {STALE} from '#src/Libraries/Time/Time';
import {NOTIFICATION_GLOBAL_ENDPOINT, NOTIFICATION_LOG_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {
  type TokenAuthQueryOptionsType,
  useTokenAuthPaginationQuery,
  useTokenAuthQuery,
} from '#src/Queries/TokenAuthQuery';
import {
  type NotificationLogPageData,
  NotificationLogPageDataSchema,
  type UserNotificationData,
  UserNotificationDataSchema,
} from '#src/Structs/ControllerStructs';

/**
 * Retrieve info on the number of each type of notification supported by Swiftarr.
 * Login not required, but may respond differently if logged in.
 */
export const useUserNotificationDataQuery = (options: TokenAuthQueryOptionsType<UserNotificationData> = {}) => {
  const {preRegistrationMode} = usePreRegistration();
  return useTokenAuthQuery<UserNotificationData>(NOTIFICATION_GLOBAL_ENDPOINT, {
    schema: UserNotificationDataSchema,
    staleTime: STALE.SECONDS.THIRTY,
    enabled: !preRegistrationMode,
    ...options,
  });
};

/**
 * The signed-in user's server notification log, newest first, one page at a time. Disabled in pre-registration (the
 * endpoint is not available then) and when `enabled` is false, such as when the notification log feature is off.
 */
export const useNotificationLogQuery = (enabled: boolean = true) => {
  const {preRegistrationMode} = usePreRegistration();
  return useTokenAuthPaginationQuery<NotificationLogPageData>(NOTIFICATION_LOG_ENDPOINT, {
    schema: NotificationLogPageDataSchema,
    enabled: enabled && !preRegistrationMode,
  });
};
