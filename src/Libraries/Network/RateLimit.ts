import {HttpStatusCode, isAxiosError} from 'axios';

import type {ErrorResponse} from '#src/Structs/ControllerStructs';

const DEFAULT_RATE_LIMIT_MESSAGE = 'Too many attempts. Please wait before trying again.';

/**
 * True when the error is an Axios HTTP 429 response. Network failures and other statuses are not.
 */
export const isRateLimitError = (error: unknown): boolean => {
  return isAxiosError(error) && error.response?.status === HttpStatusCode.TooManyRequests;
};

/**
 * Reads the `Retry-After` header of an error response as a number of seconds. Accepts either an
 * integer number of seconds or an HTTP date. Returns undefined when the header is missing or
 * unparsable (Swiftarr's photostream limit sends none).
 * @param error Any error; non-Axios errors yield undefined.
 * @param now Current time in ms, for resolving an HTTP date. Defaults to Date.now().
 */
export const getRetryAfterSeconds = (error: unknown, now: number = Date.now()): number | undefined => {
  if (!isAxiosError(error)) {
    return undefined;
  }
  const raw: unknown = error.response?.headers?.['retry-after'];
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return undefined;
  }
  const value = String(raw).trim();
  if (/^[0-9]+$/.test(value)) {
    return Number(value);
  }
  const date = Date.parse(value);
  if (Number.isNaN(date)) {
    return undefined;
  }
  return Math.max(0, Math.ceil((date - now) / 1000));
};

export interface RateLimitNotice {
  /** The server's explanation, or a generic one when it sent none. */
  message: string;
  /** When a retry should succeed. Undefined when the server gave no `Retry-After`. */
  retryAt?: Date;
}

/**
 * Describes a 429 for display. Returns undefined for anything that is not a rate-limit response.
 * @param error The mutation or query error.
 * @param submittedAt When the failed request was submitted, in ms (TanStack's `mutation.submittedAt`).
 */
export const getRateLimitNotice = (error: unknown, submittedAt?: number): RateLimitNotice | undefined => {
  if (!isRateLimitError(error) || !isAxiosError<ErrorResponse>(error)) {
    return undefined;
  }
  const reason = error.response?.data?.reason;
  const retryAfter = getRetryAfterSeconds(error, submittedAt);
  return {
    message: reason ? reason : DEFAULT_RATE_LIMIT_MESSAGE,
    retryAt:
      retryAfter !== undefined && submittedAt !== undefined ? new Date(submittedAt + retryAfter * 1000) : undefined,
  };
};
