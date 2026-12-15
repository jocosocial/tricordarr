import {AxiosError, AxiosHeaders, type AxiosResponse} from 'axios';

import {getRateLimitNotice, getRetryAfterSeconds, isRateLimitError} from '#src/Libraries/Network/RateLimit';

const makeError = (status: number, headers: Record<string, string> = {}, data: unknown = undefined) => {
  const response = {
    status,
    statusText: '',
    headers: new AxiosHeaders(headers),
    config: {headers: new AxiosHeaders()},
    data,
  } as AxiosResponse;
  return new AxiosError('failed', undefined, undefined, undefined, response);
};

describe('isRateLimitError', () => {
  it('is true only for a 429 Axios response', () => {
    expect(isRateLimitError(makeError(429))).toBe(true);
    expect(isRateLimitError(makeError(401))).toBe(false);
    expect(isRateLimitError(new Error('429'))).toBe(false);
    expect(isRateLimitError(undefined)).toBe(false);
  });
});

describe('getRetryAfterSeconds', () => {
  it('reads an integer number of seconds', () => {
    expect(getRetryAfterSeconds(makeError(429, {'retry-after': '900'}))).toBe(900);
  });

  it('reads an HTTP date relative to now', () => {
    const now = Date.parse('2026-12-14T12:00:00Z');
    expect(getRetryAfterSeconds(makeError(429, {'retry-after': 'Mon, 14 Dec 2026 12:01:00 GMT'}), now)).toBe(60);
  });

  it('is undefined when the header is missing or unparsable', () => {
    expect(getRetryAfterSeconds(makeError(429))).toBeUndefined();
    expect(getRetryAfterSeconds(makeError(429, {'retry-after': 'soon'}))).toBeUndefined();
    expect(getRetryAfterSeconds(new Error('x'))).toBeUndefined();
  });
});

describe('getRateLimitNotice', () => {
  const submittedAt = Date.parse('2026-12-14T12:00:00Z');

  it('uses the server reason and computes retryAt from Retry-After', () => {
    const notice = getRateLimitNotice(
      makeError(429, {'retry-after': '900'}, {error: true, status: 429, reason: 'Too many failed attempts.'}),
      submittedAt,
    );
    expect(notice?.message).toBe('Too many failed attempts.');
    expect(notice?.retryAt?.getTime()).toBe(submittedAt + 900_000);
  });

  it('has no retryAt without Retry-After (photostream)', () => {
    const notice = getRateLimitNotice(
      makeError(429, {}, {error: true, status: 429, reason: 'Slow down.'}),
      submittedAt,
    );
    expect(notice?.message).toBe('Slow down.');
    expect(notice?.retryAt).toBeUndefined();
  });

  it('falls back to a generic message without a reason', () => {
    expect(getRateLimitNotice(makeError(429), submittedAt)?.message).toMatch(/too many attempts/i);
  });

  it('is undefined for anything but a 429', () => {
    expect(getRateLimitNotice(makeError(500), submittedAt)).toBeUndefined();
    expect(getRateLimitNotice(null, submittedAt)).toBeUndefined();
  });
});
