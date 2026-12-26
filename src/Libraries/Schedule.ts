import type {InfiniteData} from '@tanstack/react-query';
import {parseISO} from 'date-fns';
import moment from 'moment-timezone';
import ical, {type VEvent} from 'node-ical';

import {EventType} from '#src/Enums/EventType';
import type {ScheduleSourceKey} from '#src/Enums/ScheduleSource';
import {AgeRatingHelpers} from '#src/Helpers/Enums/AgeRatingHelpers';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {addMinutesToWallClock, wallClockOfInstant} from '#src/Libraries/Time/ShipTime';
import type {EventData, FezData, FezListData} from '#src/Structs/ControllerStructs';
import type {ScheduleCardMarkerType, ScheduleFilterSettings} from '#src/Types';

/**
 * Resolves which schedule sources should be included, falling back to the config-driven
 * default set when no source is explicitly selected. Used by both the query-enablement logic
 * in ScheduleDayScreen and buildScheduleList below, so the two can't drift apart.
 *
 * Owned LFGs are intentionally excluded from the default set: they already arrive via the
 * Joined LFGs list, so including them by default would be redundant, not additive. The exception
 * is pre-registration mode, where the Joined LFGs list isn't available, so Owned LFGs take its
 * place under the same config setting.
 * @param filterSettings
 */
export const resolveScheduleSources = (filterSettings: ScheduleFilterSettings): Set<ScheduleSourceKey> => {
  if (filterSettings.eventSources.length) {
    return new Set(filterSettings.eventSources);
  }
  const defaults: ScheduleSourceKey[] = ['officialEvents', 'privateEvents'];
  if (filterSettings.showJoinedLfgs) {
    defaults.push(filterSettings.preRegistrationMode ? 'lfgOwned' : 'lfgJoined');
  }
  if (filterSettings.showOpenLfgs) {
    defaults.push('lfgOpen');
  }
  return new Set(defaults);
};

/**
 * Assemble an array containing all items to display in a schedule list.
 * This array should be ordered by start time.
 *
 * Sources (which lists contribute items) are additive/OR. Refinements (event type, favorite,
 * shutternaut status, age rating, unread) narrow the source they belong to and are combined with AND. See
 * resolveScheduleSources() and #458.
 * @param filterSettings
 * @param lfgJoinedData
 * @param lfgOwnedData
 * @param lfgOpenData
 * @param eventData
 * @param personalEventData
 */
export const buildScheduleList = (
  filterSettings: ScheduleFilterSettings,
  lfgJoinedData?: InfiniteData<FezListData>,
  lfgOwnedData?: InfiniteData<FezListData>,
  lfgOpenData?: InfiniteData<FezListData>,
  eventData?: EventData[],
  personalEventData?: InfiniteData<FezListData>,
): (FezData | EventData)[] => {
  const sources = resolveScheduleSources(filterSettings);

  let lfgList: FezData[] = [];
  let eventList: EventData[] = [];
  let personalEventList: FezData[] = [];

  if (sources.has('lfgJoined') && lfgJoinedData) {
    lfgList = lfgList.concat(lfgJoinedData.pages.flatMap(page => page.fezzes));
  }
  if (sources.has('lfgOwned') && lfgOwnedData) {
    lfgList = lfgList.concat(lfgOwnedData.pages.flatMap(page => page.fezzes));
  }
  if (sources.has('lfgOpen') && lfgOpenData) {
    lfgList = lfgList.concat(lfgOpenData.pages.flatMap(page => page.fezzes));
  }

  if (sources.has('officialEvents') && eventData) {
    eventData.forEach(event => {
      const matchesType = filterSettings.eventTypeFilter
        ? event.eventType === EventType[filterSettings.eventTypeFilter]
        : true;
      const matchesFavorite = filterSettings.eventFavoriteFilter ? event.isFavorite : true;
      const matchesAgeRating = AgeRatingHelpers.matchesFilter(event.ageRating, filterSettings.eventAgeRatingFilter);
      let matchesShutternaut = true;
      if (filterSettings.eventShutternautFilter) {
        matchesShutternaut = false;
        if (event.shutternautData) {
          switch (filterSettings.eventShutternautFilter) {
            case 'needsPhotographer':
              matchesShutternaut =
                event.shutternautData.needsPhotographer === true && event.shutternautData.photographers.length === 0;
              break;
            case 'hasPhotographer':
              matchesShutternaut = event.shutternautData.photographers.length > 0;
              break;
            case 'noPhotographer':
              matchesShutternaut = event.shutternautData.photographers.length === 0;
              break;
            case 'imPhotographer':
              matchesShutternaut = event.shutternautData.userIsPhotographer === true;
              break;
          }
        }
      }
      // Refinements narrow (AND), not widen (OR) — a filtered view should only ever be a
      // subset of the unfiltered one. See #458.
      if (matchesType && matchesFavorite && matchesShutternaut && matchesAgeRating) {
        eventList.push(event);
      }
    });
  }

  if (sources.has('privateEvents') && personalEventData?.pages) {
    // Unread is applied server-side via the `onlyNew` query param (see ScheduleDayScreen), so
    // there's no client-side predicate to apply here.
    personalEventList = personalEventData.pages.flatMap(page => page.fezzes);
  }

  // The order of the combinedList is important. In the event of a tie for start time, personalEvents should
  // be listed first, followed by Events then LFGs. It's possible that LFGs should be second in the priority.
  // Will see if any cases come up where that matters.
  const combinedList = [personalEventList, eventList, lfgList].flat();

  // Deduplicate items by their unique IDs
  const seenIds = new Set<string>();
  const deduplicatedList: (FezData | EventData)[] = [];
  for (const item of combinedList) {
    const id = 'fezID' in item ? item.fezID : item.eventID;
    if (!seenIds.has(id)) {
      seenIds.add(id);
      deduplicatedList.push(item);
    }
  }

  return deduplicatedList.sort((a, b) => {
    if (a.startTime && b.startTime) {
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    }
    // Return 0 if both startTime are undefined (order remains unchanged)
    return 0;
  });
};

/**
 * Determine the index of the item in a list of schedule objects should be considered
 * the one where "now" is. This enables the user to jump (roughly) to that point in
 * the list. Items are compared with `apparentNow` as instants, so a zone change between now and an item is exact.
 * @param apparentNow The instant to compare with (see `getApparentNow`). For a list showing one day, pass that day's
 * apparent now so the list scrolls to the same time of day as now.
 * @param itemList List of items, in start order.
 */
export const getScheduleScrollIndex = (apparentNow: Date, itemList: ScheduleListItem[]) => {
  const nowMs = apparentNow.getTime();
  for (let i = 0; i < itemList.length; i++) {
    // Creating a dedicated variable makes the parser happier.
    const scheduleItem = itemList[i];
    if (!scheduleItem.startTime || !scheduleItem.timeZoneID) {
      break;
    }
    if (nowMs <= parseISO(scheduleItem.startTime).getTime()) {
      // The current i index is the next event in the schedule. Put another way,
      // it's the first upcoming event.

      // We now want to go back in time and find the start of the next chunk of the schedule.
      // So we recurse backwards until we find an element that doesn't share the same
      // Separator ID as the first element before the current element. Confused? Yeah me too.
      let previousMarkerID: string | undefined;
      for (let r = 1; r < itemList.length - i; r++) {
        const previousItem = itemList[i - r];
        if (!previousItem || !previousItem.startTime || !previousItem.timeZoneID) {
          break;
        }
        let separatorID = getScheduleListTimeSeparatorID(previousItem.startTime, previousItem.timeZoneID);
        if (!previousMarkerID) {
          previousMarkerID = separatorID;
        } else {
          if (separatorID !== previousMarkerID) {
            // This is +1 because we've already advanced the loop to the next item,
            // but we wanted the previous one.
            return i - r + 1;
          }
        }
      }
      // When in doubt, do current - 1.
      return i - 1;
    }
  }
  // If we have ScheduleItems but Now is beyond the last one of the day, simply set the index to the last possible item.
  if (itemList.length > 0) {
    return itemList.length - 1;
  }
  // List of zero or any other situation, just return 0 (start of list);
  return 0;
};

/**
 * Whether schedule items show "now" and "soon" markers at all: always during the sailing, and outside it only when asked
 * for (the markers then follow the apparent now on the mapped cruise week).
 * @param now The real current date/time.
 * @param startDate Start Date() of the cruise, typically midnight in the port TZ.
 * @param endDate End Date() of the cruise, typically midnight in the port TZ. Exclusive.
 * @param showMarkersOutsideCruiseWeek Show them outside [startDate, endDate) as well.
 */
export const areScheduleMarkersShown = (
  now: Date,
  startDate: Date,
  endDate: Date,
  showMarkersOutsideCruiseWeek: boolean,
): boolean => showMarkersOutsideCruiseWeek || (now >= startDate && now < endDate);

/** How long before an item starts it counts as "soon", in milliseconds. */
const SOON_WINDOW_MS = 30 * 60 * 1000;

/**
 * Determines if a schedule item should display a "now" or "soon" marker. Both are instant comparisons against
 * `apparentNow`: "now" is `start <= apparentNow < end` and "soon" is the half hour before the start. They need no zone
 * and no cruise day, so an item that crosses midnight or the day boundary, or a zone change, is handled the same as any
 * other. Whether markers show at all outside the cruise week is the caller's decision (`areScheduleMarkersShown`).
 * @param item The schedule item (event or LFG)
 * @param apparentNow The instant to compare with (see `getApparentNow`): the real now during the sailing.
 */
export const getScheduleItemMarker = (item: ScheduleListItem, apparentNow: Date): ScheduleCardMarkerType => {
  if (!item.startTime || !item.endTime || !item.timeZoneID) {
    return;
  }
  const start = parseISO(item.startTime).getTime();
  const end = parseISO(item.endTime).getTime();
  const nowMs = apparentNow.getTime();
  if (start <= nowMs && nowMs < end) {
    return 'now';
  } else if (start - SOON_WINDOW_MS <= nowMs && nowMs < start) {
    return 'soon';
  }
};

/**
 * Returns a string identifier of a schedule item's start: the calendar day and "HH:MM" on the ship's clocks in the
 * item's own zone. It marks a block of time that we care about for things like rendering separators or determining
 * when "now" is and if this is block we are in. The day is part of it so that items at the same clock time on
 * different days are different blocks, and the zone keeps it independent of the device.
 * @param startTime ISO8601 start of the item.
 * @param timeZoneID The item's time zone ID.
 */
export const getScheduleListTimeSeparatorID = (startTime: string, timeZoneID: string) =>
  moment(startTime).tz(timeZoneID).format('YYYY-MM-DD HH:mm');

/** The day of the cruise an item is listed under, in a list divided by day. */
export interface ScheduleListDay {
  /** The ship's calendar date of the day, such as `2027-02-21`. The same for every item of the day. */
  key: string;
  /** The day as a divider names it, such as "Sunday Feb 21st", or "Feb 21st" without the day of the week. */
  label: string;
}

/**
 * The day of the cruise an item starting at `startTime` is listed under: the ship's date in `timeZoneID`, the zone in
 * force at its start, with the hours before `dayBoundaryHour` counted as the night before. That is the day the server
 * files it under and the day picker shows it under. Every list divided by day uses it, on every form factor, so an
 * item is under the same day everywhere. Never reads the device zone.
 */
export const getScheduleListDay = (
  startTime: string,
  timeZoneID: string,
  dayBoundaryHour: number,
  includeDayOfWeek: boolean = true,
): ScheduleListDay => {
  const {year, month, day} = addMinutesToWallClock(wallClockOfInstant(startTime, timeZoneID), -dayBoundaryHour * 60);
  // A calendar date with no time, so reading it as UTC involves no zone.
  const date = moment.utc({year, month: month - 1, date: day});
  return {
    key: date.format('YYYY-MM-DD'),
    label: date.format(includeDayOfWeek ? 'dddd MMM Do' : 'MMM Do'),
  };
};

/**
 * The label of the day divider above `item` in a single column list divided by day, or undefined when it needs none:
 * it is on the same day as `previous`, or either one has no start or zone to place it by. Pass no `previous` for the
 * first item of the list, which always gets one when it can be placed.
 */
export const getScheduleListDayDivider = (
  previous: Pick<ScheduleListItem, 'startTime' | 'timeZoneID'> | undefined,
  item: Pick<ScheduleListItem, 'startTime' | 'timeZoneID'>,
  dayBoundaryHour: number,
  includeDayOfWeek: boolean = true,
): string | undefined => {
  if (!item.startTime || !item.timeZoneID) {
    return undefined;
  }
  const day = getScheduleListDay(item.startTime, item.timeZoneID, dayBoundaryHour, includeDayOfWeek);
  if (!previous) {
    return day.label;
  }
  if (!previous.startTime || !previous.timeZoneID) {
    return undefined;
  }
  return getScheduleListDay(previous.startTime, previous.timeZoneID, dayBoundaryHour).key === day.key
    ? undefined
    : day.label;
};

export const getCalFeedFromUrl = async (feedUrl: string) => {
  const icalResponse = await ical.async.fromURL(feedUrl);
  const events: VEvent[] = [];
  for (const event of Object.values(icalResponse)) {
    if (event?.type === 'VEVENT') {
      events.push(event);
    }
  }
  return events;
};

export const getEventUid = (eventUid: string) => {
  if (eventUid.includes('@')) {
    return eventUid.split('@')[0];
  }
  return eventUid;
};
