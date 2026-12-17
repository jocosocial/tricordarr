import {HttpStatusCode, isAxiosError} from 'axios';

import {createLogger} from '#src/Libraries/Logger';
import {getRetryAfterSeconds} from '#src/Libraries/Network/RateLimit';
import type {OutboxError, OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';

const logger = createLogger('OutboxDrain.ts');

/** 5XX answers in a row after which an item stops retrying on its own. */
export const OUTBOX_MAX_SERVER_ERRORS = 5;

const RETRY_DELAYS_MS = [15_000, 30_000, 60_000, 120_000, 300_000];

/**
 * What a failed send means for the item.
 * - `rejected`: the server refused it (4XX). Retrying the same content cannot work.
 * - `conflict`: the server knows the idempotency key but will not return the content (409).
 * - `auth`: the session's token was refused (401). Nothing was created.
 * - `rateLimited`: 429. Nothing was created; try again after a wait.
 * - `retry`: network error, timeout or 5XX. The server may or may not have acted.
 */
export type OutboxSendFailure = 'rejected' | 'conflict' | 'auth' | 'rateLimited' | 'retry';

export interface OutboxSendFailureInfo {
  failure: OutboxSendFailure;
  status?: number;
  reason: string;
  retryAfterSeconds?: number;
}

/**
 * Sorts a send error into what the outbox should do about it.
 */
export const classifySendError = (error: unknown, now: number = Date.now()): OutboxSendFailureInfo => {
  const status = isAxiosError<ErrorResponse>(error) ? error.response?.status : undefined;
  const serverReason = isAxiosError<ErrorResponse>(error) ? error.response?.data?.reason : undefined;
  const reason = serverReason || (error instanceof Error ? error.message : String(error));
  if (status === undefined || status >= 500) {
    return {failure: 'retry', status, reason};
  }
  if (status === HttpStatusCode.Unauthorized) {
    return {failure: 'auth', status, reason};
  }
  if (status === HttpStatusCode.TooManyRequests) {
    return {failure: 'rateLimited', status, reason, retryAfterSeconds: getRetryAfterSeconds(error, now)};
  }
  if (status === HttpStatusCode.Conflict) {
    return {failure: 'conflict', status, reason};
  }
  return {failure: 'rejected', status, reason};
};

/**
 * How long to wait before the next send after `failures` transient failures in a row: 15 seconds, doubling
 * to a 5 minute ceiling, spread by up to 20% either way so devices do not all return at once.
 * @param random A number in [0, 1), injected for tests.
 */
export const getNextAttemptDelayMs = (failures: number, random: number = Math.random()): number => {
  const base = RETRY_DELAYS_MS[Math.min(Math.max(failures, 1), RETRY_DELAYS_MS.length) - 1];
  return Math.round(base * (0.8 + random * 0.4));
};

/**
 * The queued items that may be sent at `now`, oldest first: not open in a form and not waiting out a delay.
 */
export const getSendableItems = (items: OutboxItem[], editing: ReadonlySet<string>, now: number): OutboxItem[] =>
  items.filter(
    item =>
      item.state === 'queued' &&
      !editing.has(item.id) &&
      (item.nextAttemptAt === undefined || Date.parse(item.nextAttemptAt) <= now),
  );

/**
 * When the outbox next has something to send that it cannot send yet, in ms since the epoch: the nearest
 * end of a retry delay that is still ahead of `now`, among queued items not open in a form. Undefined when
 * nothing is waiting out a delay.
 */
export const getNextAttemptTime = (
  items: OutboxItem[],
  editing: ReadonlySet<string>,
  now: number,
): number | undefined => {
  const times = items
    .filter(item => item.state === 'queued' && !editing.has(item.id) && item.nextAttemptAt !== undefined)
    .map(item => Date.parse(item.nextAttemptAt as string))
    .filter(time => time > now);
  return times.length > 0 ? Math.min(...times) : undefined;
};

/**
 * The change a failed send makes to its item. `before` is the item as it was before the send started, which
 * matters for `outcomeUnknown`: a definite refusal says nothing was created by this attempt, but cannot
 * vouch for an earlier attempt that never answered.
 */
export const getFailurePatch = (
  before: OutboxItem,
  info: OutboxSendFailureInfo,
  now: number,
  random?: number,
): Partial<OutboxItem> => {
  const at = new Date(now).toISOString();
  const error = (kind: OutboxError['kind']): OutboxError => ({kind, status: info.status, reason: info.reason, at});
  switch (info.failure) {
    case 'conflict':
      return {state: 'needsReview', outcomeUnknown: false, lastError: error('conflict'), nextAttemptAt: undefined};
    case 'rejected':
      return {
        state: 'needsReview',
        outcomeUnknown: before.outcomeUnknown,
        lastError: error('rejected'),
        nextAttemptAt: undefined,
      };
    case 'auth':
      // Wait before trying again: the token will not start working on its own, and an immediate retry would loop.
      return {
        state: 'queued',
        outcomeUnknown: before.outcomeUnknown,
        nextAttemptAt: new Date(now + RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1]).toISOString(),
      };
    case 'rateLimited':
      return {
        state: 'queued',
        outcomeUnknown: before.outcomeUnknown,
        nextAttemptAt: new Date(now + (info.retryAfterSeconds ?? 60) * 1000).toISOString(),
      };
    case 'retry': {
      const transientFailures = before.transientFailures + 1;
      const serverErrors = info.status !== undefined ? before.serverErrors + 1 : 0;
      if (serverErrors >= OUTBOX_MAX_SERVER_ERRORS) {
        return {
          state: 'needsReview',
          outcomeUnknown: true,
          transientFailures,
          serverErrors,
          lastError: error('transient'),
          nextAttemptAt: undefined,
        };
      }
      return {
        state: 'queued',
        outcomeUnknown: true,
        transientFailures,
        serverErrors,
        lastError: error('transient'),
        nextAttemptAt: new Date(now + getNextAttemptDelayMs(transientFailures, random)).toISOString(),
      };
    }
  }
};

export interface OutboxDrainDeps {
  sessionID: string;
  /** Sends one item and applies its effect on the app. Rejects with the request's error. */
  send: (item: OutboxItem) => Promise<void>;
  /** Called after an item was sent and removed. */
  onSent?: (item: OutboxItem) => void;
  /** Current time in ms. Injected for tests. */
  now?: () => number;
}

export interface OutboxDrainResult {
  sent: number;
  /** Set when the pass ended early: the server did not answer, refused the token, or asked for a wait. */
  stoppedBy?: 'retry' | 'auth' | 'rateLimited';
  /** True when another pass was already running for the session and this one did nothing. */
  skipped?: boolean;
}

const draining = new Set<string>();

/**
 * Sends the session's queued items one at a time, oldest first. Each item is saved as `sending` before its
 * request goes out, so a crash mid-request is seen on the next launch. The pass stops at the first item the
 * server does not answer, so a server that is down gets one request per pass. Only one pass runs per
 * session at a time.
 */
export const drainOutbox = async ({
  sessionID,
  send,
  onSent,
  now = Date.now,
}: OutboxDrainDeps): Promise<OutboxDrainResult> => {
  if (draining.has(sessionID)) {
    return {sent: 0, skipped: true};
  }
  draining.add(sessionID);
  let sent = 0;
  try {
    await OutboxStore.hydrate(sessionID);
    const attempted = new Set<string>();
    for (;;) {
      const snapshot = OutboxStore.getSnapshot(sessionID);
      const before = getSendableItems(snapshot.items, snapshot.editing, now()).find(item => !attempted.has(item.id));
      if (!before) {
        return {sent};
      }
      attempted.add(before.id);
      await OutboxStore.update(sessionID, before.id, {
        state: 'sending',
        attempts: before.attempts + 1,
        outcomeUnknown: true,
        nextAttemptAt: undefined,
      });
      try {
        await send(before);
      } catch (error) {
        const info = classifySendError(error, now());
        logger.warn('Outbox send failed', before.kind, before.id, info.failure, info.status);
        await OutboxStore.update(sessionID, before.id, getFailurePatch(before, info, now()));
        if (info.failure === 'retry' || info.failure === 'auth' || info.failure === 'rateLimited') {
          return {sent, stoppedBy: info.failure};
        }
        continue;
      }
      await OutboxStore.remove(sessionID, before.id);
      sent += 1;
      try {
        onSent?.(before);
      } catch (error) {
        // The item is sent whatever the listener does; the rest of the queue must not wait on it.
        logger.error('Outbox onSent listener failed', error);
      }
    }
  } finally {
    draining.delete(sessionID);
  }
};
