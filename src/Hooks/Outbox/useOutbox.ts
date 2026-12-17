import {useCallback, useMemo, useSyncExternalStore} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import {EMPTY_OUTBOX_SNAPSHOT, type OutboxSnapshot, OutboxStore} from '#src/Libraries/Outbox/OutboxStore';

/**
 * The session whose outbox the app is showing, or undefined when nobody is signed in: content waiting to be
 * sent belongs to an account.
 */
export const useOutboxSessionID = (): string | undefined => {
  const {currentSession} = useSession();
  return currentSession?.accountID ? currentSession.sessionID : undefined;
};

/**
 * The current session's outbox, live: the component re-renders when an item is added, sent or changed.
 * Subscribing also loads the session's file if nothing has yet.
 */
export const useOutbox = (): OutboxSnapshot => {
  const sessionID = useOutboxSessionID();
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!sessionID) {
        return () => undefined;
      }
      void OutboxStore.hydrate(sessionID);
      return OutboxStore.subscribe(sessionID, listener);
    },
    [sessionID],
  );
  const getSnapshot = useCallback(
    () => (sessionID ? OutboxStore.getSnapshot(sessionID) : EMPTY_OUTBOX_SNAPSHOT),
    [sessionID],
  );
  return useSyncExternalStore(subscribe, getSnapshot);
};

/**
 * Whether pending content is switched on (Settings > Content > Drafts & Pending). When off, forms do not offer
 * to queue or draft, and nothing is sent without the user asking. A config saved before the setting existed
 * counts as on.
 */
export const usePendingContentEnabled = (): boolean => {
  const {appConfig} = useConfig();
  return appConfig.userPreferences.enablePendingContent ?? true;
};

export interface OutboxCounts {
  /** Items that will be sent without the user doing anything, the one in flight included. */
  queued: number;
  /** Items that stopped and need the user. */
  needsReview: number;
  /** Items the user chose to keep unsent. */
  drafts: number;
  /** Everything not yet sent that the user did not park as a draft. */
  pending: number;
  /** The part of `pending` that has a place on the schedule, which is what the Schedule badge counts. */
  schedulePending: number;
}

/**
 * How many items of each standing the current session's outbox holds.
 */
export const useOutboxCounts = (): OutboxCounts => {
  const {items} = useOutbox();
  return useMemo(() => {
    const queued = items.filter(item => item.state === 'queued' || item.state === 'sending').length;
    const needsReview = items.filter(item => item.state === 'needsReview').length;
    const drafts = items.filter(item => item.state === 'draft').length;
    const schedulePending = items.filter(
      item => item.state !== 'draft' && getOutboxKind(item).getScheduleProjection?.(item) !== undefined,
    ).length;
    return {queued, needsReview, drafts, pending: queued + needsReview, schedulePending};
  }, [items]);
};
