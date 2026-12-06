import axios from 'axios';

import {getAuthHeaders} from '#src/Libraries/Network/APIClient';
import {getApiClientHeaders} from '#src/Libraries/Network/ClientHeaders';
import {withValidatedData} from '#src/Libraries/Network/Validation';
import {joinUrl} from '#src/Libraries/UrlParser';
import {USER_WHOAMI_ENDPOINT} from '#src/Queries/User/UserCacheKeys';
import {
  type CreatedUserData,
  CreatedUserDataSchema,
  type CurrentUserData,
  CurrentUserDataSchema,
  type TokenStringData,
  TokenStringDataSchema,
  type UserCreateData,
  type UserHeader,
  UserHeaderSchema,
  type UserRecoveryData,
  type UserUsernameLookupData,
} from '#src/Structs/ControllerStructs';

/**
 * Calls against an explicit server, independent of the active session's API client. Logging in
 * to a server (add account, OOBE) and reading whoami for a token that is not yet stored both have
 * to work before any session points at that server. Each response is validated against its
 * schema; a mismatch throws `ResponseValidationError`.
 */

/**
 * POST /auth/login on the given server with basic credentials.
 */
export const loginToServer = async (
  serverUrl: string,
  urlPrefix: string,
  username: string,
  password: string,
  timeout: number,
) => {
  const response = await axios.post<TokenStringData>(joinUrl(joinUrl(serverUrl, urlPrefix), '/auth/login'), undefined, {
    headers: {...getApiClientHeaders(), ...getAuthHeaders(username, password)},
    timeout,
  });
  return withValidatedData('/auth/login', response, TokenStringDataSchema);
};

/**
 * GET /user/whoami on the given server with a bearer token.
 */
export const fetchWhoami = async (serverUrl: string, urlPrefix: string, token: string, timeout: number) => {
  const response = await axios.get<CurrentUserData>(joinUrl(joinUrl(serverUrl, urlPrefix), USER_WHOAMI_ENDPOINT), {
    headers: {...getApiClientHeaders(), ...getAuthHeaders(undefined, undefined, token)},
    timeout,
  });
  return withValidatedData(USER_WHOAMI_ENDPOINT, response, CurrentUserDataSchema).data;
};

/**
 * POST /user/create on the given server (unauthenticated). Used to register on a server chosen in
 * the add-account flow, which no session may point at yet.
 */
export const createUserOnServer = async (
  serverUrl: string,
  urlPrefix: string,
  data: UserCreateData,
  timeout: number,
) => {
  const response = await axios.post<CreatedUserData>(joinUrl(joinUrl(serverUrl, urlPrefix), '/user/create'), data, {
    headers: getApiClientHeaders(),
    timeout,
  });
  return withValidatedData('/user/create', response, CreatedUserDataSchema);
};

/**
 * POST /auth/recovery on the given server (unauthenticated): set a new password using a recovery
 * key, registration code or the old password.
 */
export const recoverAccountOnServer = async (
  serverUrl: string,
  urlPrefix: string,
  data: UserRecoveryData,
  timeout: number,
) => {
  const response = await axios.post<TokenStringData>(joinUrl(joinUrl(serverUrl, urlPrefix), '/auth/recovery'), data, {
    headers: getApiClientHeaders(),
    timeout,
  });
  return withValidatedData('/auth/recovery', response, TokenStringDataSchema);
};

/**
 * POST /auth/username on the given server (unauthenticated): find an account's username from its
 * registration code plus the password or recovery key.
 */
export const lookupUsernameOnServer = async (
  serverUrl: string,
  urlPrefix: string,
  data: UserUsernameLookupData,
  timeout: number,
) => {
  const response = await axios.post<UserHeader>(joinUrl(joinUrl(serverUrl, urlPrefix), '/auth/username'), data, {
    headers: getApiClientHeaders(),
    timeout,
  });
  return withValidatedData('/auth/username', response, UserHeaderSchema);
};
