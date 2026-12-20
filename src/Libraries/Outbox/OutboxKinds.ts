import type {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {OutboxItem, OutboxItemKind} from '#src/Libraries/Outbox/OutboxSchema';

/**
 * Where an outbox item belongs on the schedule: enough to place and label it before the server has it.
 */
export interface OutboxScheduleProjection {
  title: string;
  /**
   * As the request holds it: a ship wall clock (`2027-02-24T14:00:00`), or an instant for a request queued before wall
   * clocks were sent. Resolve it with `resolveScheduleTimes`; never `new Date(...)` it.
   */
  startTime: string;
  /** The same form as `startTime`. */
  endTime: string;
  location?: string;
}

/**
 * What the app needs to know about one kind of outbox item in order to list it, reopen it and, if it has a
 * time, show it on the schedule. Sending is not here because it needs hooks; see `useOutboxSenders`.
 */
export interface OutboxKindDefinition<TItem extends OutboxItem> {
  /** What the content is, as a noun: 'Private Event'. */
  getLabel: (item: TItem) => string;
  getTitle: (item: TItem) => string;
  /** One line under the title in a list. */
  getSummary: (item: TItem) => string | undefined;
  /** The path of the form that edits the item. */
  getEditPath: (item: TItem) => string;
  /** Omitted for content that has no place on the schedule. */
  getScheduleProjection?: (item: TItem) => OutboxScheduleProjection | undefined;
}

/**
 * What kind of chat a fez type is, as the user knows it.
 */
export const getFezOutboxLabel = (fezType: FezType): string => {
  if (FezTypeHelpers.isSeamailType(fezType)) {
    return 'Seamail';
  }
  if (FezTypeHelpers.isLFGType(fezType)) {
    return 'LFG';
  }
  return 'Private Event';
};

type OutboxKindDefinitions = {
  [K in OutboxItemKind]: OutboxKindDefinition<Extract<OutboxItem, {kind: K}>>;
};

/**
 * Every kind of content the outbox can hold. Adding a content type means a member of `OutboxItemSchema`,
 * an entry here and a sender in `useOutboxSenders`; the compiler asks for the last two.
 */
export const OutboxKinds: OutboxKindDefinitions = {
  fezCreate: {
    getLabel: item => getFezOutboxLabel(item.body.fezType),
    getTitle: item => item.body.title || item.users.map(user => user.username).join(', ') || 'Untitled',
    getSummary: item => item.body.firstPost?.text || item.body.location || item.body.info || undefined,
    getEditPath: item => {
      if (FezTypeHelpers.isSeamailType(item.body.fezType)) {
        return AppPaths.seamailCreate({outboxID: item.id});
      }
      if (FezTypeHelpers.isLFGType(item.body.fezType)) {
        return AppPaths.lfgCreate({outboxID: item.id});
      }
      return AppPaths.personalEventCreate({outboxID: item.id});
    },
    // Only private events are placed on the schedule: an LFG or Seamail that is not sent yet is listed
    // under Drafts & Pending.
    getScheduleProjection: item =>
      FezTypeHelpers.isPrivateEventType(item.body.fezType) && item.body.startTime && item.body.endTime
        ? {
            title: item.body.title,
            startTime: item.body.startTime,
            endTime: item.body.endTime,
            location: item.body.location || undefined,
          }
        : undefined,
  },
};

/**
 * The definition of an item's kind, typed loosely enough to call with any item.
 */
export const getOutboxKind = (item: OutboxItem): OutboxKindDefinition<OutboxItem> =>
  OutboxKinds[item.kind] as OutboxKindDefinition<OutboxItem>;
