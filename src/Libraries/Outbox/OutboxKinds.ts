import {AppPaths} from '#src/Libraries/AppPaths';
import type {OutboxItem, OutboxItemKind} from '#src/Libraries/Outbox/OutboxSchema';

/**
 * Where an outbox item belongs on the schedule: enough to place and label it before the server has it.
 */
export interface OutboxScheduleProjection {
  title: string;
  /** ISO8601. */
  startTime: string;
  /** ISO8601. */
  endTime: string;
  location?: string;
}

/**
 * What the app needs to know about one kind of outbox item in order to list it, reopen it and, if it has a
 * time, show it on the schedule. Sending is not here because it needs hooks; see `useOutboxSenders`.
 */
export interface OutboxKindDefinition<TItem extends OutboxItem> {
  /** What the content is, as a noun: 'Private Event'. */
  label: string;
  getTitle: (item: TItem) => string;
  /** One line under the title in a list. */
  getSummary: (item: TItem) => string | undefined;
  /** The path of the form that edits the item. */
  getEditPath: (item: TItem) => string;
  /** Omitted for content that has no place on the schedule. */
  getScheduleProjection?: (item: TItem) => OutboxScheduleProjection | undefined;
}

type OutboxKindDefinitions = {
  [K in OutboxItemKind]: OutboxKindDefinition<Extract<OutboxItem, {kind: K}>>;
};

/**
 * Every kind of content the outbox can hold. Adding a content type means a member of `OutboxItemSchema`,
 * an entry here and a sender in `useOutboxSenders`; the compiler asks for the last two.
 */
export const OutboxKinds: OutboxKindDefinitions = {
  personalEventCreate: {
    label: 'Private Event',
    getTitle: item => item.body.title,
    getSummary: item => item.body.location || item.body.info || undefined,
    getEditPath: item => AppPaths.personalEventCreate({outboxID: item.id}),
    getScheduleProjection: item =>
      item.body.startTime && item.body.endTime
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
