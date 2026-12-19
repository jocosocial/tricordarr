import {createLogger} from '#src/Libraries/Logger';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStorage} from '#src/Libraries/Storage/OutboxStorage';

const logger = createLogger('OutboxStore.ts');

/**
 * What subscribers see of a session's outbox. The object is replaced, never changed in place, so it can be
 * compared by reference.
 */
export interface OutboxSnapshot {
  /** Oldest first. */
  items: OutboxItem[];
  /** False until the session's file has been read. */
  loaded: boolean;
  /** Goes up each time the user asks for a send, so the runner can react to it. */
  kick: number;
  /** IDs of items open in a form. The runner leaves these alone. */
  editing: ReadonlySet<string>;
}

interface SessionOutbox {
  snapshot: OutboxSnapshot;
  listeners: Set<() => void>;
  hydration?: Promise<void>;
  writes: Promise<void>;
}

/** The outbox of no session, and of a session before anything is known about it. */
export const EMPTY_OUTBOX_SNAPSHOT: OutboxSnapshot = {items: [], loaded: false, kick: 0, editing: new Set()};

const sessions = new Map<string, SessionOutbox>();

const getSession = (sessionID: string): SessionOutbox => {
  let session = sessions.get(sessionID);
  if (!session) {
    session = {snapshot: EMPTY_OUTBOX_SNAPSHOT, listeners: new Set(), writes: Promise.resolve()};
    sessions.set(sessionID, session);
  }
  return session;
};

const publish = (session: SessionOutbox, patch: Partial<OutboxSnapshot>) => {
  session.snapshot = {...session.snapshot, ...patch};
  session.listeners.forEach(listener => listener());
};

/**
 * Queues a write of the session's current items behind any write already under way, so writes land in
 * order. A failed write is logged; the items stay in memory and the next change writes them again.
 */
const persist = (sessionID: string, session: SessionOutbox): Promise<void> => {
  const write = () => OutboxStorage.write(sessionID, session.snapshot.items);
  session.writes = session.writes.then(write, write).catch(error => {
    logger.error('Failed to write outbox', sessionID, error);
  });
  return session.writes;
};

const byCreatedAt = (a: OutboxItem, b: OutboxItem) => a.createdAt.localeCompare(b.createdAt);

/**
 * Per-session store of content waiting to reach the server: queued sends and the drafts kept beside them.
 * It is the source of truth while the app runs and mirrors every change to a file (OutboxStorage). Nothing
 * here touches React; components read it through `useOutbox`.
 */
export const OutboxStore = {
  /**
   * Reads the session's file into memory, once. An item stored as `sending` belonged to a request the app
   * did not live to see answered, so it goes back to `queued` with its outcome unknown.
   */
  hydrate: (sessionID: string): Promise<void> => {
    const session = getSession(sessionID);
    if (!session.hydration) {
      session.hydration = OutboxStorage.read(sessionID).then(stored => {
        const items = stored
          .map(item => (item.state === 'sending' ? {...item, state: 'queued' as const, outcomeUnknown: true} : item))
          .sort(byCreatedAt);
        publish(session, {items, loaded: true});
      });
    }
    return session.hydration;
  },

  /**
   * Calls `listener` after every change to the session's outbox. Returns the unsubscribe function.
   */
  subscribe: (sessionID: string, listener: () => void): (() => void) => {
    const session = getSession(sessionID);
    session.listeners.add(listener);
    return () => {
      session.listeners.delete(listener);
    };
  },

  /**
   * The session's outbox as it stands. The same object is returned until something changes.
   */
  getSnapshot: (sessionID: string): OutboxSnapshot => getSession(sessionID).snapshot,

  /**
   * One item of a session, if it is in memory.
   */
  get: (sessionID: string, id: string): OutboxItem | undefined =>
    getSession(sessionID).snapshot.items.find(item => item.id === id),

  /**
   * Adds an item. Resolves once it is on disk.
   */
  add: async (sessionID: string, item: OutboxItem): Promise<void> => {
    await OutboxStore.hydrate(sessionID);
    const session = getSession(sessionID);
    publish(session, {items: [...session.snapshot.items, item].sort(byCreatedAt)});
    await persist(sessionID, session);
  },

  /**
   * Changes fields of an item and stamps `updatedAt`. Does nothing if the item is gone. Resolves once the
   * change is on disk.
   */
  update: async (sessionID: string, id: string, patch: Partial<OutboxItem>): Promise<void> => {
    await OutboxStore.hydrate(sessionID);
    const session = getSession(sessionID);
    if (!session.snapshot.items.some(item => item.id === id)) {
      return;
    }
    const updatedAt = new Date().toISOString();
    publish(session, {
      items: session.snapshot.items.map(item =>
        item.id === id ? ({...item, ...patch, updatedAt} as OutboxItem) : item,
      ),
    });
    await persist(sessionID, session);
  },

  /**
   * Removes an item. Resolves once the change is on disk.
   */
  remove: async (sessionID: string, id: string): Promise<void> => {
    await OutboxStore.hydrate(sessionID);
    const session = getSession(sessionID);
    if (!session.snapshot.items.some(item => item.id === id)) {
      return;
    }
    publish(session, {items: session.snapshot.items.filter(item => item.id !== id)});
    await persist(sessionID, session);
  },

  /**
   * Asks for an item to be sent now: a draft or reviewed item becomes `queued`, any retry delay is dropped,
   * and the runner is woken. `idempotencyKey` replaces the item's key, for a send that must not be
   * recognised as a retry of the last one.
   */
  requestSend: async (sessionID: string, id: string, idempotencyKey?: string): Promise<void> => {
    await OutboxStore.hydrate(sessionID);
    const session = getSession(sessionID);
    const target = session.snapshot.items.find(item => item.id === id);
    if (!target || target.state === 'sending') {
      return;
    }
    const updatedAt = new Date().toISOString();
    publish(session, {
      kick: session.snapshot.kick + 1,
      items: session.snapshot.items.map(item => {
        if (item.id !== id || item.state === 'sending') {
          return item;
        }
        return {
          ...item,
          state: 'queued' as const,
          nextAttemptAt: undefined,
          transientFailures: 0,
          serverErrors: 0,
          idempotencyKey: idempotencyKey ?? item.idempotencyKey,
          outcomeUnknown: idempotencyKey !== undefined ? false : item.outcomeUnknown,
          updatedAt,
        };
      }),
    });
    await persist(sessionID, session);
  },

  /**
   * Removes everything that is not a draft: what is queued, in flight or held for review. Drafts are
   * kept. A request already in flight cannot be recalled, so its content may still reach the server.
   * Resolves once the change is on disk.
   */
  removePending: async (sessionID: string): Promise<void> => {
    await OutboxStore.hydrate(sessionID);
    const session = getSession(sessionID);
    if (session.snapshot.items.every(item => item.state === 'draft')) {
      return;
    }
    publish(session, {items: session.snapshot.items.filter(item => item.state === 'draft')});
    await persist(sessionID, session);
  },

  /**
   * Marks an item as open in a form, or no longer. Held in memory only: the hold ends with the app.
   */
  setEditing: (sessionID: string, id: string, editing: boolean): void => {
    const session = getSession(sessionID);
    if (session.snapshot.editing.has(id) === editing) {
      return;
    }
    const next = new Set(session.snapshot.editing);
    if (editing) {
      next.add(id);
    } else {
      next.delete(id);
    }
    publish(session, {editing: next});
  },

  /**
   * Deletes everything of a session, as when the session is removed or its account signs out.
   */
  removeAllForSession: (sessionID: string): Promise<void> => {
    const session = getSession(sessionID);
    const prior = session.hydration;
    // Taking the hydration slot at once keeps a read from starting while the delete runs: a read that saw
    // the file before it was deleted would otherwise put the deleted items back when it landed.
    const removal = (async () => {
      await prior;
      publish(session, {items: [], editing: new Set(), loaded: true});
      const remove = async () => OutboxStorage.remove(sessionID);
      session.writes = session.writes.then(remove, remove).catch(error => {
        logger.error('Failed to delete outbox', sessionID, error);
      });
      await session.writes;
    })();
    session.hydration = removal;
    return removal;
  },

  /**
   * Forgets everything held in memory. For tests.
   */
  reset: (): void => {
    sessions.clear();
  },
};
