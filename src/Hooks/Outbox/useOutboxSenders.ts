import {useMemo} from 'react';

import {usePersonalEventOutboxSender} from '#src/Hooks/Fez/usePersonalEventOutbox';
import type {OutboxItem, OutboxItemKind} from '#src/Libraries/Outbox/OutboxSchema';

/**
 * One send function per kind of outbox item. Each does the request and then applies the result to the query
 * cache, like a mutation hook's `onSuccess`, and rejects with the request's error.
 */
export type OutboxSenders = {
  [K in OutboxItemKind]: (item: Extract<OutboxItem, {kind: K}>) => Promise<void>;
};

/**
 * The send function of every kind of outbox item, for the runner. They live in hooks because sending needs
 * the session's API client and cache reducers.
 */
export const useOutboxSenders = (): OutboxSenders => {
  const personalEventCreate = usePersonalEventOutboxSender();
  return useMemo(() => ({personalEventCreate}), [personalEventCreate]);
};
