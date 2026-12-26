import type {UseQueryResult} from '@tanstack/react-query';
import type {AxiosError} from 'axios';

import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useMaintenanceBlocked} from '#src/Hooks/Server/useMaintenanceBlocked';
import {STALE} from '#src/Libraries/Time/Time';
import {NOTIFICATION_GLOBAL_ENDPOINT, NOTIFICATION_LOG_ENDPOINT} from '#src/Queries/Alert/NotificationCacheKeys';
import {useOpenQuery} from '#src/Queries/OpenQuery';
import {
  type TokenAuthQueryOptionsType,
  useTokenAuthPaginationQuery,
  useTokenAuthQuery,
} from '#src/Queries/TokenAuthQuery';
import {
  type ErrorResponse,
  type NotificationLogPageData,
  NotificationLogPageDataSchema,
  type UserNotificationData,
  UserNotificationDataSchema,
} from '#src/Structs/ControllerStructs';

/**
 * Retrieve info on the number of each type of notification supported by Swiftarr.
 * There is no data while maintenance mode keeps the user out, so no badge or count points at something they can't open.
 */
export const useUserNotificationDataQuery = (
  options: TokenAuthQueryOptionsType<UserNotificationData> = {},
): UseQueryResult<UserNotificationData, AxiosError<ErrorResponse>> => {
  const {preRegistrationMode} = usePreRegistration();
  const isBlocked = useMaintenanceBlocked();
  const result = useTokenAuthQuery<UserNotificationData>(NOTIFICATION_GLOBAL_ENDPOINT, {
    schema: UserNotificationDataSchema,
    staleTime: STALE.SECONDS.THIRTY,
    enabled: !preRegistrationMode,
    ...options,
  });
  return isBlocked
    ? ({...result, data: undefined} as UseQueryResult<UserNotificationData, AxiosError<ErrorResponse>>)
    : result;
};

/**
 * The same endpoint for someone who is signed out. The server answers with the state that is the same for everyone, such
 * as the disabled features.
 */
export const useSignedOutNotificationDataQuery = (enabled: boolean) => {
  const {isLoggedIn} = useSession();
  return useOpenQuery<UserNotificationData>(NOTIFICATION_GLOBAL_ENDPOINT, {
    schema: UserNotificationDataSchema,
    staleTime: STALE.SECONDS.THIRTY,
    enabled: enabled && !isLoggedIn,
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
