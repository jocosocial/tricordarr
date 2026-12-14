import {HttpStatusCode, isAxiosError} from 'axios';

import {ResponseValidationError} from '#src/Libraries/Network/ResponseValidationError';

/**
 * True when the error is an Axios HTTP response in the 4XX client-error range.
 * Network failures and 5XX responses are not client errors.
 */
export const isHttpClientError = (error: Error): boolean => {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status !== undefined && status >= 400 && status < 500;
};

/**
 * True when the error is an Axios HTTP 404 response. Network failures and other statuses are not.
 */
export const isHttpNotFoundError = (error: Error | null): boolean => {
  return isAxiosError(error) && error.response?.status === HttpStatusCode.NotFound;
};

/**
 * True when the error is an Axios HTTP 409 response. Network failures and other statuses are not.
 */
export const isHttpConflictError = (error: Error | null): boolean => {
  return isAxiosError(error) && error.response?.status === HttpStatusCode.Conflict;
};

/**
 * True when the server answered but the body didn't match the endpoint's schema.
 */
export const isResponseValidationError = (error: Error | null): boolean => {
  return error instanceof ResponseValidationError;
};

/**
 * React Query retry predicate that never retries HTTP 4XX responses or responses that failed
 * schema validation; both would fail the same way again.
 * Other failures (5XX, timeouts, network errors) retry until `failureCount`
 * reaches `maxRetries`, matching React Query's numeric `retry` semantics.
 */
export const shouldRetryQuery =
  (maxRetries: number) =>
  (failureCount: number, error: Error): boolean => {
    if (isHttpClientError(error) || isResponseValidationError(error)) {
      return false;
    }
    return failureCount < maxRetries;
  };
