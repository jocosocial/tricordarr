import {useNavigation} from '@react-navigation/native';
import {useCallback} from 'react';
import {v4 as uuidv4} from 'uuid';

import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useOutboxSessionID} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertOfflineSubmit} from '#src/Libraries/Alerts/OutboxAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {isResponseValidationError} from '#src/Libraries/Network/Retry';
import type {PersonalEventCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
import {postFezCreate} from '#src/Queries/Fez/FezMutations';
import type {FezContentData} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

/**
 * Returns the function the outbox runner calls to send a queued private event. It is the outbox's
 * counterpart of `useFezCreateMutation`: the same request, followed by the same cache reducer, without the
 * mutation's error snackbar (a queued send failing is expected and shown on the item instead).
 */
export const usePersonalEventOutboxSender = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createFez, invalidateFez} = useFezCacheReducer();

  return useCallback(
    async (item: PersonalEventCreateOutboxItem): Promise<void> => {
      try {
        const response = await postFezCreate(apiPost, {...item.body, idempotencyKey: item.idempotencyKey});
        createFez(response.data);
      } catch (error) {
        if (error instanceof Error && isResponseValidationError(error)) {
          // Invalidation, "outcome unknown" case: the server created the event but its reply could not be
          // read, so there is nothing to write into the cache. The send still counts as done.
          void invalidateFez();
          return;
        }
        throw error;
      }
    },
    [apiPost, createFez, invalidateFez],
  );
};

export interface PersonalEventOfflineSubmitArgs {
  /** The request as it would have been sent, idempotency key included. */
  fezContentData: FezContentData;
  values: FezFormValues;
  /** True when a request went out and got no answer, so the event may already exist. */
  attempted: boolean;
}

/**
 * Returns the handler a private event form calls when the server could not be reached: it asks the user
 * whether to queue the event, keep it as a draft or go on editing, stores the answer in the outbox and
 * leaves the form. `outboxID` names the outbox item the form was opened from, which is then replaced
 * instead of a second one being added.
 */
export const usePersonalEventOfflineSubmit = (outboxID?: string) => {
  const sessionID = useOutboxSessionID();
  const navigation = useNavigation();
  const openPath = useOpenPath();
  const {setSnackbarPayload} = useSnackbar();
  const {setHasUnsavedWork} = useErrorHandler();

  return useCallback(
    async ({fezContentData, values, attempted}: PersonalEventOfflineSubmitArgs): Promise<void> => {
      if (!sessionID) {
        return;
      }
      const choice = await alertOfflineSubmit('event', attempted);
      if (choice === 'edit') {
        return;
      }
      const {idempotencyKey, ...body} = fezContentData;
      const now = new Date().toISOString();
      const content = {
        state: choice === 'queue' ? ('queued' as const) : ('draft' as const),
        idempotencyKey: idempotencyKey ?? uuidv4(),
        body,
        users: values.initialUsers,
        outcomeUnknown: attempted,
        transientFailures: 0,
        serverErrors: 0,
        lastError: undefined,
        nextAttemptAt: undefined,
      };
      const existing = outboxID ? OutboxStore.get(sessionID, outboxID) : undefined;
      if (existing) {
        await OutboxStore.update(sessionID, existing.id, {
          ...content,
          attempts: existing.attempts + (attempted ? 1 : 0),
        });
      } else {
        await OutboxStore.add(sessionID, {
          ...content,
          id: uuidv4(),
          kind: 'personalEventCreate',
          attempts: attempted ? 1 : 0,
          createdAt: now,
          updatedAt: now,
        });
      }
      setHasUnsavedWork(false);
      navigation.goBack();
      if (choice === 'queue') {
        setSnackbarPayload({
          message: `Not sent yet. '${body.title}' will be sent when Twitarr can be reached.`,
          messageType: 'info',
        });
      } else {
        setSnackbarPayload({
          message: `Saved as a draft. '${body.title}' will not be sent until you send it.`,
          messageType: 'info',
          action: {label: 'View', onPress: () => openPath(AppPaths.draftsSettings())},
        });
      }
    },
    [sessionID, outboxID, navigation, openPath, setSnackbarPayload, setHasUnsavedWork],
  );
};
