import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';

/**
 * One row of the Drafts section: a reply draft from a composer, or an outbox item the user kept as a draft.
 * The two stay in their own shapes; this only lets one list hold both.
 */
export type DraftsListEntry = {source: 'composer'; draft: ComposerDraft} | {source: 'outbox'; item: OutboxItem};

export interface DraftsList {
  /** Outbox items on their way to the server or stopped on it, oldest first: the order they are sent in. */
  waiting: OutboxItem[];
  /** Everything parked until the user acts, most recently saved first. */
  drafts: DraftsListEntry[];
}

const getUpdatedAt = (entry: DraftsListEntry) =>
  entry.source === 'composer' ? entry.draft.updatedAt : entry.item.updatedAt;

/**
 * Splits everything unsent on this device into what is waiting to be sent and what is a draft.
 */
export const buildDraftsList = (composerDrafts: ComposerDraft[], outboxItems: OutboxItem[]): DraftsList => {
  const waiting = outboxItems
    .filter(item => item.state !== 'draft')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const drafts: DraftsListEntry[] = [
    ...outboxItems.filter(item => item.state === 'draft').map(item => ({source: 'outbox' as const, item})),
    ...composerDrafts.map(draft => ({source: 'composer' as const, draft})),
  ].sort((a, b) => getUpdatedAt(b).localeCompare(getUpdatedAt(a)));
  return {waiting, drafts};
};

/**
 * Where an outbox item stands, in words for the user. Never reads as "sent": until the server has the
 * content, every wording says it is still on this device.
 * @param automatic False when pending content is switched off, so a queued item waits for the user.
 */
export const getOutboxStatusText = (item: OutboxItem, automatic: boolean = true): string => {
  switch (item.state) {
    case 'sending':
      return 'Sending…';
    case 'queued':
      if (!automatic) {
        return 'Not sent yet. Queue When Offline is turned off, so it will only be sent when you tap Send Now.';
      }
      return item.outcomeUnknown
        ? 'Not sent yet. The last try got no answer; it will be finished when Twitarr can be reached.'
        : 'Not sent yet. It will be sent when Twitarr can be reached.';
    case 'needsReview':
      return `Not sent. Needs review: ${item.lastError?.reason ?? 'the server did not accept it.'}`;
    case 'draft':
      return 'Draft. It will not be sent until you send it.';
  }
};
