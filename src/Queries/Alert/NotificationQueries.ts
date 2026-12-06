import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {STALE} from '#src/Libraries/Time/Time';
import {NOTIFICATION_GLOBAL_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {type TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {type UserNotificationData, UserNotificationDataSchema} from '#src/Structs/ControllerStructs';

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
