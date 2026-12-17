import type {InfiniteData} from '@tanstack/react-query';
import {parseISO} from 'date-fns';
import ical, {type VEvent} from 'node-ical';

import {EventType} from '#src/Enums/EventType';
import type {ScheduleSourceKey} from '#src/Enums/ScheduleSource';
import {AgeRatingHelpers} from '#src/Helpers/Enums/AgeRatingHelpers';
import {getTimeZoneOffset} from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import type {EventData, FezData, FezListData} from '#src/Structs/ControllerStructs';
import type {CruiseDayTime, ScheduleCardMarkerType, ScheduleFilterSettings} from '#src/Types';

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
 * the list.
 * @param nowDayTime CruiseDayTime of the current day and minutes into the day that we are.
 * @param itemList List of items
 * @param calcDayTime Computes the CruiseDayTime of an instant (see useCalcCruiseDayTime).
 * @param referenceTimeZoneID Time Zone ID to use for "now" (typically the boat timezone at current time).
 */
export const getScheduleScrollIndex = (
  nowDayTime: CruiseDayTime,
  itemList: ScheduleListItem[],
  calcDayTime: (date: Date) => CruiseDayTime,
  referenceTimeZoneID: string,
) => {
  for (let i = 0; i < itemList.length; i++) {
    // Creating a dedicated variable makes the parser happier.
    const scheduleItem = itemList[i];
    if (!scheduleItem.startTime || !scheduleItem.timeZoneID) {
      break;
    }
    const itemStartDayTime = calcDayTime(parseISO(scheduleItem.startTime));
    const tzOffset = getTimeZoneOffset(referenceTimeZoneID, scheduleItem.timeZoneID, scheduleItem.startTime);
    // ScheduleItems that are present in the early hours of the day (00:00-03:00)
    // mess with the detection since their dayMinutes are large (coming from the previous day).
    // Skip these for consideration of the now index.
    if (nowDayTime.cruiseDay !== itemStartDayTime.cruiseDay) {
      continue;
    }
    if (nowDayTime.dayMinutes - tzOffset <= itemStartDayTime.dayMinutes) {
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
        let separatorID = getScheduleListTimeSeparatorID(new Date(previousItem.startTime));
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
    // I have no idea why all of this was here if it was so "simple".
    // Commenting out until I can test it more.
    // // Creating a dedicated variable makes the parser happier.
    // const scheduleItem = itemList[itemList.length - 1];
    // if (!scheduleItem.startTime || !scheduleItem.timeZoneID) {
    //   return itemList.length - 1;
    // }
    // const lastItemStartDayTime = calcDayTime(parseISO(scheduleItem.startTime));
    // const lastItemTzOffset = getTimeZoneOffset(referenceTimeZoneID, scheduleItem.timeZoneID, scheduleItem.startTime);
    // if (
    //   nowDayTime.cruiseDay === lastItemStartDayTime.cruiseDay &&
    //   nowDayTime.dayMinutes - lastItemTzOffset >= lastItemStartDayTime.dayMinutes
    // ) {
    //   return itemList.length - 1;
    // }
    return itemList.length - 1;
  }
  // List of zero or any other situation, just return 0 (start of list);
  return 0;
};

/**
 * Determines if a schedule item should display a "now" or "soon" marker.
 * @param item The schedule item (event or LFG)
 * @param tzOffset Offset from the boat timezone at "now" to the item's timezone (in minutes)
 * @param nowDate Current date/time
 * @param startDate Start Date() of the cruise, typically midnight in the port TZ.
 * @param endDate End Date() of the cruise, typically midnight in the port TZ.
 * @param showMarkersOutsideCruiseWeek When false, markers are suppressed unless nowDate falls within [startDate, endDate).
 * @param calcDayTime Computes the CruiseDayTime of an instant (see useCalcCruiseDayTime).
 */
export const getScheduleItemMarker = (
  item: ScheduleListItem,
  tzOffset: number,
  nowDate: Date,
  startDate: Date,
  endDate: Date,
  showMarkersOutsideCruiseWeek: boolean,
  calcDayTime: (date: Date) => CruiseDayTime,
): ScheduleCardMarkerType => {
  if (!item.startTime || !item.endTime || !item.timeZoneID) {
    return;
  }
  if (!showMarkersOutsideCruiseWeek && (nowDate < startDate || nowDate >= endDate)) {
    return;
  }
  const itemStartTime = parseISO(item.startTime);
  const itemEndTime = parseISO(item.endTime);
  const eventStartDayTime = calcDayTime(itemStartTime);
  const eventEndDayTime = calcDayTime(itemEndTime);
  const nowDayTime = calcDayTime(nowDate);

  if (
    nowDayTime.cruiseDay === eventStartDayTime.cruiseDay &&
    nowDayTime.dayMinutes - tzOffset >= eventStartDayTime.dayMinutes &&
    nowDayTime.dayMinutes - tzOffset < eventEndDayTime.dayMinutes
  ) {
    return 'now';
  } else if (
    nowDayTime.cruiseDay === eventStartDayTime.cruiseDay &&
    nowDayTime.dayMinutes - tzOffset >= eventStartDayTime.dayMinutes - 30 &&
    nowDayTime.dayMinutes - tzOffset < eventStartDayTime.dayMinutes
  ) {
    return 'soon';
  }
};

/**
 * Returns a string identifier of a schedule item. Convention is this is "HH:MM" which indicates
 * a block of time that we care about for things like rendering separators or determining when
 * "now" is and if this is block we are in.
 * @param date Date object to generate the ID for.
 */
export const getScheduleListTimeSeparatorID = (date: Date) => `${date.getHours()}:${date.getMinutes()}`;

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
