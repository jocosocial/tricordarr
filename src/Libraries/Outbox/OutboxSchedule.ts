import {getOutboxStatusText} from '#src/Libraries/Outbox/DraftsList';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import type {OutboxItem, OutboxItemState} from '#src/Libraries/Outbox/OutboxSchema';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';
import type {CruiseDayTime} from '#src/Types';

/**
 * An outbox item placed on the schedule: something the user scheduled that the server does not have yet.
 * It carries the same time fields as an event or chat so the schedule lists can sort and label it, and
 * `outboxID` instead of an `eventID` or `fezID`, which is how the lists tell it apart.
 */
export interface PendingScheduleItem {
  outboxID: string;
  state: OutboxItemState;
  title: string;
  /** ISO8601. */
  startTime: string;
  /** ISO8601. */
  endTime: string;
  /** The ship's time zone at `startTime`. */
  timeZoneID: string;
  location?: string;
  /** Where the item stands, in words for the user. */
  statusText: string;
}

/** Anything a schedule list can show: an event, a chat with a time, or an unsent item. */
export type ScheduleListItem = EventData | FezData | PendingScheduleItem;

interface PendingScheduleOptions {
  /** 1-based cruise day to keep, or undefined for every day. */
  cruiseDay?: number;
  /** Computes the CruiseDayTime of an instant (see useCalcCruiseDayTime). */
  calcDayTime: (date: Date) => CruiseDayTime;
  /** The ship's time zone at an instant (see useTimeZone). */
  tzAtTime: (time?: Date) => string;
  /** False when pending content is switched off and queued items wait for the user. Defaults to true. */
  automatic?: boolean;
}

/**
 * The outbox items that belong on the schedule, in start order. Drafts are left out: the user parked
 * those, and a draft on the schedule would read as a plan that is under way. The cruise day of an item is
 * worked out the same way the fez cache reducer places a created event, so an item does not change days
 * when it is sent.
 */
export const getPendingScheduleItems = (
  items: OutboxItem[],
  {cruiseDay, calcDayTime, tzAtTime, automatic = true}: PendingScheduleOptions,
): PendingScheduleItem[] => {
  const pending: PendingScheduleItem[] = [];
  for (const item of items) {
    if (item.state === 'draft') {
      continue;
    }
    const projection = getOutboxKind(item).getScheduleProjection?.(item);
    if (!projection) {
      continue;
    }
    const start = new Date(projection.startTime);
    if (Number.isNaN(start.getTime())) {
      continue;
    }
    if (cruiseDay !== undefined && calcDayTime(start).cruiseDay !== cruiseDay) {
      continue;
    }
    pending.push({
      outboxID: item.id,
      state: item.state,
      title: projection.title,
      startTime: projection.startTime,
      endTime: projection.endTime,
      timeZoneID: tzAtTime(start),
      location: projection.location,
      statusText: getOutboxStatusText(item, automatic),
    });
  }
  return pending.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
};

/**
 * Adds unsent items to a schedule list, keeping it in start order. On a tie the unsent item goes first.
 * Items without a start time keep their place.
 */
export const mergePendingScheduleItems = <TItem extends EventData | FezData>(
  list: TItem[],
  pending: PendingScheduleItem[],
): (TItem | PendingScheduleItem)[] => {
  if (pending.length === 0) {
    return list;
  }
  return [...pending, ...list].sort((a, b) => {
    if (a.startTime && b.startTime) {
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    }
    return 0;
  });
};
