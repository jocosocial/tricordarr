import {useNavigation} from '@react-navigation/native';
import {useCallback, useEffect, useState} from 'react';
import {v4 as uuidv4} from 'uuid';

import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useFezCacheReducer} from '#src/Hooks/Fez/useFezCacheReducer';
import {useOutbox, useOutboxSessionID} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertOfflineSubmit} from '#src/Libraries/Alerts/OutboxAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {isResponseValidationError} from '#src/Libraries/Network/Retry';
import type {FezCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
import {postFezCreate} from '#src/Queries/Fez/FezMutations';
import type {FezContentData, UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Returns the function the outbox runner calls to send a queued chat (Seamail, LFG or private event). It is
 * the outbox's counterpart of `useFezCreateMutation`: the same request, followed by the same cache reducer,
 * without the mutation's error snackbar (a queued send failing is expected and shown on the item instead).
 */
export const useFezOutboxSender = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {createFez, invalidateFez} = useFezCacheReducer();

  return useCallback(
    async (item: FezCreateOutboxItem): Promise<void> => {
      try {
        const response = await postFezCreate(apiPost, {...item.body, idempotencyKey: item.idempotencyKey});
        createFez(response.data, item.forUser);
      } catch (error) {
        if (error instanceof Error && isResponseValidationError(error)) {
          // Invalidation, "outcome unknown" case: the server created the chat but its reply could not be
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

export interface FezOfflineSubmitArgs {
  /** The request as it would have been sent, idempotency key included. */
  fezContentData: FezContentData;
  /** The headers of the request's `initialUsers`, kept so the form can be reopened without the server. */
  users: UserHeader[];
  /** True when a request went out and got no answer, so the chat may already exist. */
  attempted: boolean;
  /** Set when the chat is created as a privileged user; see `FezCreateOutboxItemSchema`. */
  forUser?: string;
}

/**
 * Returns the handler a chat create form (Seamail, LFG or private event) calls when the server could not be
 * reached: it asks the user whether to queue the content, keep it as a draft or go on editing, stores the
 * answer in the outbox and leaves the form. `outboxID` names the outbox item the form was opened from, which
 * is then replaced instead of a second one being added.
 * @param noun What is being created, for the prompt: 'event', 'LFG', 'Seamail'.
 */
export const useFezOfflineSubmit = (noun: string, outboxID?: string) => {
  const sessionID = useOutboxSessionID();
  const navigation = useNavigation();
  const openPath = useOpenPath();
  const {setSnackbarPayload} = useSnackbar();
  const {setHasUnsavedWork} = useErrorHandler();

  return useCallback(
    async ({fezContentData, users, attempted, forUser}: FezOfflineSubmitArgs): Promise<void> => {
      if (!sessionID) {
        return;
      }
      const choice = await alertOfflineSubmit(noun, attempted);
      if (choice === 'edit') {
        return;
      }
      const {idempotencyKey, ...body} = fezContentData;
      const now = new Date().toISOString();
      const content = {
        state: choice === 'queue' ? ('queued' as const) : ('draft' as const),
        idempotencyKey: idempotencyKey ?? uuidv4(),
        body,
        users,
        forUser,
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
          kind: 'fezCreate',
          attempts: attempted ? 1 : 0,
          createdAt: now,
          updatedAt: now,
        });
      }
      const name = body.title ? `'${body.title}'` : `Your ${noun}`;
      setHasUnsavedWork(false);
      navigation.goBack();
      if (choice === 'queue') {
        setSnackbarPayload({
          message: `Not sent yet. ${name} will be sent when Twitarr can be reached.`,
          messageType: 'info',
        });
      } else {
        setSnackbarPayload({
          message: `Saved as a draft. ${name} will not be sent until you send it.`,
          messageType: 'info',
          action: {label: 'View', onPress: () => openPath(AppPaths.draftsSettings())},
        });
      }
    },
    [sessionID, noun, outboxID, navigation, openPath, setSnackbarPayload, setHasUnsavedWork],
  );
};

/** Where a form stands on the outbox item it was asked to reopen. */
export type FezOutboxEditState =
  {status: 'loading' | 'missing' | 'locked'} | {status: 'ready'; item: FezCreateOutboxItem};

/**
 * Finds the outbox item a create form was opened from and holds it against the runner while the form is
 * mounted. `locked` means it is being sent, or an earlier send may already have reached the server, so it
 * cannot be changed.
 */
export const useFezOutboxEdit = (outboxID: string): FezOutboxEditState => {
  const sessionID = useOutboxSessionID();
  const {items, loaded} = useOutbox();
  const item = items.find(candidate => candidate.id === outboxID && candidate.kind === 'fezCreate');
  // The item as it was when the form opened. Sending it removes it from the outbox a moment before the
  // screen is replaced, and the form must not fall back to "no longer waiting" in between.
  const [opened, setOpened] = useState(item);
  if (!opened && item) {
    setOpened(item);
  }

  useEffect(() => {
    if (!sessionID) {
      return undefined;
    }
    OutboxStore.setEditing(sessionID, outboxID, true);
    return () => OutboxStore.setEditing(sessionID, outboxID, false);
  }, [sessionID, outboxID]);

  if (!loaded) {
    return {status: 'loading'};
  }
  if (!opened) {
    return {status: 'missing'};
  }
  if (opened.state === 'sending' || opened.outcomeUnknown) {
    return {status: 'locked'};
  }
  return {status: 'ready', item: opened};
};
