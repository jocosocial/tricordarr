import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useOutbox, useOutboxSessionID, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {type OutboxSenders, useOutboxSenders} from '#src/Hooks/Outbox/useOutboxSenders';
import {createLogger} from '#src/Libraries/Logger';
import {drainOutbox, getNextAttemptTime, getSendableItems} from '#src/Libraries/Outbox/OutboxDrain';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {CLIENT_HEALTH_ENDPOINT} from '#src/Queries/Client/ClientCacheKeys';
import {isHealthyResponse} from '#src/Queries/Client/ClientQueries';
import {type HealthResponse, HealthResponseSchema} from '#src/Structs/ControllerStructs';

const logger = createLogger('OutboxRunner.tsx');

/** How often the server is probed while it is marked unreachable and something is waiting to be sent. */
const PROBE_INTERVAL_MS = 15_000;

/** The shortest wait before the runner looks at the outbox again. */
const MIN_WAKE_MS = 1_000;

/**
 * Sends one item with the sender of its kind. The cast is sound because the sender is picked by the
 * item's own `kind`; TypeScript cannot follow that through the indexed lookup.
 */
const sendWith = (senders: OutboxSenders, item: OutboxItem): Promise<void> =>
  (senders[item.kind] as (item: OutboxItem) => Promise<void>)(item);

/**
 * Sends what is waiting in the outbox whenever it can be sent: when something is queued, when the server
 * comes back, when the app returns to the foreground and when the user asks. While the server is marked
 * unreachable, queries are off and nothing else would notice it returning, so the runner probes the
 * healthcheck itself, but only while something is waiting. With pending content switched off it sends only
 * what the user asks for with Send Now. Renders nothing.
 */
export const OutboxRunner = () => {
  const sessionID = useOutboxSessionID();
  const {items, editing, kick, loaded} = useOutbox();
  const enabled = usePendingContentEnabled();
  const {disruptionDetected, apiGet, setErrorCount} = useSwiftarrQueryClient();
  const senders = useOutboxSenders();
  const {setSnackbarPayload} = useSnackbar();
  // Bumped by the timer and by the app returning to the foreground, to make the effect below look again.
  const [wake, setWake] = useState(0);
  const lastProbeAt = useRef(0);
  const lastKick = useRef(kick);

  /**
   * Whether the server answers its healthcheck. Asked directly, not through a query, so a failure neither
   * counts toward the disruption threshold nor raises the error snackbar.
   */
  const probeServer = useCallback(async (): Promise<boolean> => {
    try {
      const response = await apiGet<HealthResponse, undefined>(CLIENT_HEALTH_ENDPOINT, undefined, {
        schema: HealthResponseSchema,
      });
      return isHealthyResponse(response.data);
    } catch {
      return false;
    }
  }, [apiGet]);

  const onSent = useCallback(
    (item: OutboxItem) => {
      setSnackbarPayload({message: `Sent '${getOutboxKind(item).getTitle(item)}'.`, messageType: 'success'});
    },
    [setSnackbarPayload],
  );

  useEffect(() => {
    if (!sessionID || !loaded) {
      return;
    }
    const now = Date.now();
    if (getSendableItems(items, editing, now).length === 0) {
      return;
    }
    const kicked = kick !== lastKick.current;
    lastKick.current = kick;
    // Switched off, nothing is sent on the runner's own initiative. Send Now still works.
    if (!enabled && !kicked) {
      return;
    }

    /**
     * One pass over the outbox, after checking that the server is back if it was marked unreachable.
     */
    const run = async () => {
      if (disruptionDetected) {
        if (!kicked && now - lastProbeAt.current < PROBE_INTERVAL_MS) {
          return;
        }
        lastProbeAt.current = now;
        if (!(await probeServer())) {
          return;
        }
        logger.info('Server answered its healthcheck, clearing the disruption');
        setErrorCount(0);
      }
      const result = await drainOutbox({sessionID, send: item => sendWith(senders, item), onSent});
      if (result.sent > 0 || result.stoppedBy) {
        logger.info('Outbox pass finished', result);
      }
    };
    run().catch(error => logger.error('Outbox pass failed', error));
  }, [
    sessionID,
    loaded,
    enabled,
    items,
    editing,
    kick,
    wake,
    disruptionDetected,
    probeServer,
    senders,
    onSent,
    setErrorCount,
  ]);

  // Wake up when the next thing can happen: the next probe while the server is unreachable, otherwise the
  // end of the nearest retry delay. No timer runs while nothing is queued.
  useEffect(() => {
    const queued = items.filter(item => item.state === 'queued');
    if (!sessionID || !enabled || queued.length === 0) {
      return undefined;
    }
    const nextAttempt = getNextAttemptTime(items, editing, Date.now());
    const delay = disruptionDetected
      ? PROBE_INTERVAL_MS
      : nextAttempt !== undefined
        ? Math.max(nextAttempt - Date.now(), MIN_WAKE_MS)
        : undefined;
    if (delay === undefined) {
      return undefined;
    }
    const timer = setTimeout(() => setWake(value => value + 1), delay);
    return () => clearTimeout(timer);
  }, [sessionID, enabled, items, editing, disruptionDetected, wake]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setWake(value => value + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  return null;
};
