import type {InfiniteData} from '@tanstack/react-query';
import {parseISO} from 'date-fns';
import moment from 'moment-timezone';
import React, {type PropsWithChildren} from 'react';

import {
  COMPACT_THEME_DURATION_MINUTES,
  DAY_PLANNER_CONFIG,
  DayPlannerContext,
  type DayPlannerContextType,
  type DayPlannerMetrics,
  getDayPlannerMetrics,
} from '#src/Context/Contexts/DayPlannerContext';
import {EventType} from '#src/Enums/EventType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getCruiseDayWindow, getMinutesIntoDay, getTimeSlots} from '#src/Libraries/Time/DayPlannerTime';
import type {EventData, FezData, FezListData} from '#src/Structs/ControllerStructs';
import type {
  DayPlannerColor,
  DayPlannerItem,
  DayPlannerItemWithLayout,
  DayPlannerThemeColors,
} from '#src/Types/DayPlanner';

/**
 * Color for a red/gold team event, matched by title (special case kept from web app), or undefined for any other.
 */
const getTeamColor = (title: string): DayPlannerColor | undefined => {
  if (title.toLowerCase().includes('gold team')) {
    return 'goldTeam';
  }
  if (title.toLowerCase().includes('red team')) {
    return 'redTeam';
  }
  return undefined;
};

/**
 * Determine the color for a Day Planner item based on its type, title, and eventType.
 * Matches the color scheme used in ScheduleDayScreen, with special cases for red/gold team events.
 */
const getDayPlannerColor = (item: {
  type: 'event' | 'lfg' | 'personalEvent';
  title: string;
  eventType?: string;
}): DayPlannerColor => {
  if (item.type === 'event') {
    // Check for shadow events first (matches EventCard behavior)
    if (item.eventType === EventType.shadow) {
      return 'shadow';
    }
    return getTeamColor(item.title) ?? 'schedule';
  }
  if (item.type === 'lfg') {
    return 'lfg';
  }
  return 'personalEvent';
};

/**
 * Color for an event on the Shutternaut Calendar, matching the web shared schedule: grey when the current
 * user is photographing it, then red/gold team, then the schedule blue. Shadow events are not set apart.
 */
export const getShutternautCalendarColor = (event: EventData): DayPlannerColor => {
  if (event.shutternautData?.userIsPhotographer) {
    return 'photographer';
  }
  return getTeamColor(event.title) ?? 'schedule';
};

/**
 * Get the background color for a Day Planner card based on its color type.
 * Matches the color scheme used in ScheduleDayScreen (EventCard and FezCard).
 */
const getBackgroundColor = (color: DayPlannerColor, colors: DayPlannerThemeColors): string => {
  switch (color) {
    case 'redTeam':
      return colors.jocoRed;
    case 'goldTeam':
      return colors.twitarrYellow;
    case 'shadow':
      return colors.jocoPurple;
    case 'schedule':
      return colors.twitarrNeutralButton;
    case 'lfg':
      return colors.outline;
    case 'personalEvent':
      return colors.twitarrOrange;
    case 'photographer':
      return colors.outline;
  }
};

/**
 * Get the text color for a Day Planner card based on its color type.
 * Gold team needs dark text for contrast; all others use white.
 */
const getTextColor = (color: DayPlannerColor, colors: DayPlannerThemeColors): string => {
  switch (color) {
    case 'goldTeam':
      return colors.onTwitarrYellow;
    default:
      return colors.constantWhite;
  }
};

/**
 * Convert an EventData to a DayPlannerItem.
 */
const fromEvent = (event: EventData): DayPlannerItem => {
  const type = 'event';
  return {
    id: event.eventID,
    title: event.title,
    startTime: parseISO(event.startTime),
    endTime: parseISO(event.endTime),
    type,
    color: getDayPlannerColor({type, title: event.title, eventType: event.eventType}),
    location: event.location,
    eventData: event,
  };
};

/**
 * Convert a FezData to a DayPlannerItem.
 */
const fromFez = (fez: FezData): DayPlannerItem | null => {
  if (!fez.startTime || !fez.endTime) {
    return null;
  }
  const type = FezTypeHelpers.isLFGType(fez.fezType) ? 'lfg' : 'personalEvent';
  return {
    id: fez.fezID,
    title: fez.title,
    startTime: parseISO(fez.startTime),
    endTime: parseISO(fez.endTime),
    type,
    color: getDayPlannerColor({type, title: fez.title}),
    cancelled: fez.cancelled,
    location: fez.location,
    fezData: fez,
  };
};

/**
 * Build a list of DayPlannerItems from various data sources.
 * Combines events, LFGs, and personal events into a single sorted list.
 */
const buildDayPlannerItems = (
  eventData?: EventData[],
  lfgData?: InfiniteData<FezListData>,
  personalEventData?: InfiniteData<FezListData>,
): DayPlannerItem[] => {
  const items: DayPlannerItem[] = [];

  // Add events
  if (eventData) {
    eventData.forEach(event => {
      items.push(fromEvent(event));
    });
  }

  // Add LFGs
  if (lfgData?.pages) {
    lfgData.pages.forEach(page => {
      page.fezzes.forEach(fez => {
        const item = fromFez(fez);
        if (item) {
          items.push(item);
        }
      });
    });
  }

  // Add personal events
  if (personalEventData?.pages) {
    personalEventData.pages.forEach(page => {
      page.fezzes.forEach(fez => {
        const item = fromFez(fez);
        if (item) {
          items.push(item);
        }
      });
    });
  }

  // Deduplicate by ID in case the same fez/event appears in multiple sources
  const seenIds = new Set<string>();
  const dedupedItems: DayPlannerItem[] = [];
  for (const item of items) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      dedupedItems.push(item);
    }
  }

  // Sort by start time
  return dedupedItems.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
};

/**
 * Build the Shutternaut Calendar's items from its events, colored by photographer status rather than event type.
 */
const buildShutternautCalendarItems = (eventData?: EventData[]): DayPlannerItem[] => {
  if (!eventData) {
    return [];
  }
  return eventData
    .map(event => ({...fromEvent(event), color: getShutternautCalendarColor(event)}))
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
};

/**
 * Order items for lane allocation: earliest start first, then longest first so long events claim the left
 * lanes, then title and id so items with the same times keep the same lanes across refetches.
 */
const compareItemsForLayout = (a: DayPlannerItem, b: DayPlannerItem): number => {
  const startDiff = a.startTime.getTime() - b.startTime.getTime();
  if (startDiff !== 0) {
    return startDiff;
  }
  const durationDiff = b.endTime.getTime() - b.startTime.getTime() - (a.endTime.getTime() - a.startTime.getTime());
  if (durationDiff !== 0) {
    return durationDiff;
  }
  const titleCompare = a.title.localeCompare(b.title);
  if (titleCompare !== 0) {
    return titleCompare;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};

/**
 * Clip an item's display times to the day boundaries and calculate display properties.
 * Returns null if the item doesn't intersect the display window.
 */
const adjustItemForDisplay = (
  item: DayPlannerItem,
  dayStart: Date,
  dayEnd: Date,
  compactThemeEvents?: boolean,
): DayPlannerItem | null => {
  // Check if item intersects the day's display window
  if (item.endTime <= dayStart || item.startTime >= dayEnd) {
    return null;
  }

  // Clone the item with adjusted times
  const adjustedItem = {...item};

  // Cap "Theme:" events to a short display duration so all-day themes don't dominate the timeline
  if (compactThemeEvents && item.title.startsWith('Theme:')) {
    const compactMs = COMPACT_THEME_DURATION_MINUTES * 60 * 1000;
    const actualDurationMs = item.endTime.getTime() - item.startTime.getTime();
    if (actualDurationMs > compactMs) {
      adjustedItem.endTime = new Date(item.startTime.getTime() + compactMs);
      adjustedItem.compactedTheme = true;
    }
  }

  // Extend very short events for visibility
  const durationMs = adjustedItem.endTime.getTime() - adjustedItem.startTime.getTime();
  const minDurationMs = DAY_PLANNER_CONFIG.MIN_EVENT_DURATION_MINUTES * 60 * 1000;
  if (durationMs < minDurationMs) {
    adjustedItem.endTime = new Date(adjustedItem.startTime.getTime() + minDurationMs);
  }

  // Clip to day boundaries
  if (adjustedItem.startTime < dayStart) {
    adjustedItem.startTime = dayStart;
  }
  if (adjustedItem.endTime > dayEnd) {
    adjustedItem.endTime = dayEnd;
  }

  return adjustedItem;
};

/**
 * Calculate layout information for overlapping items.
 * Groups overlapping items and assigns column positions.
 * Ported from SitePrivateEventController.swift lines 290-340, with tie-breaks (see compareItemsForLayout) so
 * items that start together keep the same lanes across refetches.
 *
 * @param pinnedItemId - Item to keep in the first column. Items overlapping it move to later columns; the rest are
 * assigned as usual.
 */
export const calculateItemLayout = (
  items: DayPlannerItem[],
  dayStart: Date,
  dayEnd: Date,
  compactThemeEvents?: boolean,
  pinnedItemId?: string,
  metrics: DayPlannerMetrics = getDayPlannerMetrics(),
): DayPlannerItemWithLayout[] => {
  // Adjust items for display and filter out non-intersecting ones
  const adjustedItems = items
    .map(item => adjustItemForDisplay(item, dayStart, dayEnd, compactThemeEvents))
    .filter((item): item is DayPlannerItem => item !== null);

  // Sort by start time, with tie-breaks so lanes are stable
  const sorted = [...adjustedItems].sort(compareItemsForLayout);

  // Track column assignments for overlapping items
  let columnEndTimes: Date[] = [];
  let groupEndTime = new Date(0);
  const itemColumnMap = new Map<string, number>();
  const pinnedItem = sorted.find(item => item.id === pinnedItemId);

  for (const item of sorted) {
    // Check if this item starts after the current group ends - reset columns
    if (groupEndTime <= item.startTime) {
      columnEndTimes = [];
      groupEndTime = new Date(0);
    }

    // Items overlapping the pinned item must leave the first column free for it, even if they start before it.
    const yieldsFirstColumn =
      pinnedItem !== undefined &&
      item.id !== pinnedItem.id &&
      item.startTime < pinnedItem.endTime &&
      item.endTime > pinnedItem.startTime;
    if (yieldsFirstColumn && columnEndTimes.length === 0) {
      columnEndTimes.push(new Date(0));
    }

    // Find an available column or create a new one
    let columnIndex = columnEndTimes.findIndex(
      (endTime, index) => endTime <= item.startTime && !(yieldsFirstColumn && index === 0),
    );
    if (columnIndex === -1) {
      // Need a new column
      columnIndex = columnEndTimes.length;
      columnEndTimes.push(item.endTime);
    } else {
      // Reuse existing column
      columnEndTimes[columnIndex] = item.endTime;
    }

    itemColumnMap.set(item.id, columnIndex);
    groupEndTime = new Date(Math.max(groupEndTime.getTime(), item.endTime.getTime()));
  }

  // Calculate total columns for each item by finding max column used in overlapping items
  const result: DayPlannerItemWithLayout[] = [];

  for (const item of sorted) {
    // Find all items that overlap with this one
    const overlapping = sorted.filter(other => other.startTime < item.endTime && other.endTime > item.startTime);
    const totalColumns = Math.max(...overlapping.map(o => (itemColumnMap.get(o.id) ?? 0) + 1));

    // Calculate pixel positions
    const minutesFromDayStart = (item.startTime.getTime() - dayStart.getTime()) / (1000 * 60);
    const durationMinutes = (item.endTime.getTime() - item.startTime.getTime()) / (1000 * 60);

    const topOffset = (minutesFromDayStart / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight;
    const height = Math.max(
      (durationMinutes / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight,
      metrics.minEventHeight,
    );

    result.push({
      ...item,
      columnIndex: itemColumnMap.get(item.id) ?? 0,
      totalColumns,
      topOffset,
      height,
    });
  }

  return result;
};

/**
 * Generate time slot rows for the Day Planner timeline: labels only on the hour marks, read on the ship's clocks at
 * each row (see `getTimeSlots`). By default the timeline is the nominal full-day one (TOTAL_HOURS rows starting from
 * dayStart); callers pass totalSlots for the real length of the day or a shorter window.
 */
const generateTimeSlotLabels: DayPlannerContextType['generateTimeSlotLabels'] = (
  dayStart,
  zones,
  totalSlots = DAY_PLANNER_CONFIG.TOTAL_HOURS * DAY_PLANNER_CONFIG.SLOTS_PER_HOUR,
) => getTimeSlots(dayStart, zones, totalSlots, DAY_PLANNER_CONFIG.MINUTES_PER_ROW);

/**
 * Calculate the day start and end times for a given cruise day (see `getCruiseDayWindow`): the day boundary hour on the
 * ship's clocks that day to the same on the next, so the day is as long as it really is.
 *
 * @param cruiseStartDate - The start date of the cruise
 * @param cruiseDay - The cruise day (1-indexed)
 * @param dayBoundaryHour - Hour (0-23, ship time) the day starts, from the server.
 * @param zones - The zone table and port zone.
 */
const getDayBoundaries: DayPlannerContextType['getDayBoundaries'] = (
  cruiseStartDate,
  cruiseDay,
  dayBoundaryHour,
  zones,
) => getCruiseDayWindow(cruiseStartDate, cruiseDay, dayBoundaryHour, zones);

/**
 * Get the total height of the timeline in pixels.
 * @param totalSlots - Number of rows in the timeline. Defaults to the full-day timeline.
 * @param metrics - Planner geometry for the current text size.
 */
const getTimelineHeight = (
  totalSlots: number = DAY_PLANNER_CONFIG.TOTAL_HOURS * DAY_PLANNER_CONFIG.SLOTS_PER_HOUR,
  metrics: DayPlannerMetrics = getDayPlannerMetrics(),
): number => {
  return totalSlots * metrics.rowHeight;
};

/**
 * Compute a timeline window that fits just the given items, using their displayed times (so compact
 * Theme events and the minimum-duration extension are respected). Returns null when there are no items.
 * dayEnd is on a whole hour, and also leaves room for the minimum card height, since a short last card must not
 * overflow the timeline.
 *
 * @param items - Items to fit.
 * @param timeZoneID - IANA timezone used to floor the start to the hour.
 * @param compactThemeEvents - Whether long Theme events are measured at their compact duration.
 */
export const getItemsTimelineWindow = (
  items: DayPlannerItem[],
  timeZoneID: string,
  compactThemeEvents?: boolean,
  metrics: DayPlannerMetrics = getDayPlannerMetrics(),
): {dayStart: Date; dayEnd: Date} | null => {
  const unboundedStart = new Date(-8.64e15);
  const unboundedEnd = new Date(8.64e15);
  const displayed = items
    .map(item => adjustItemForDisplay(item, unboundedStart, unboundedEnd, compactThemeEvents))
    .filter((item): item is DayPlannerItem => item !== null);
  if (displayed.length === 0) {
    return null;
  }

  const earliestStartMs = Math.min(...displayed.map(item => item.startTime.getTime()));
  // Must be on the hour: generateTimeSlotLabels derives hour labels from the slot index relative to
  // dayStart, so this guarantees the top row has an hour label.
  const dayStart = moment(earliestStartMs).tz(timeZoneID).startOf('hour').toDate();

  const minCardMs = (metrics.minEventHeight / metrics.rowHeight) * DAY_PLANNER_CONFIG.MINUTES_PER_ROW * 60 * 1000;
  const latestEndMs = Math.max(
    ...displayed.map(item => Math.max(item.endTime.getTime(), item.startTime.getTime() + minCardMs)),
  );
  const hourMs = 60 * 60 * 1000;
  const hours = Math.ceil((latestEndMs - dayStart.getTime()) / hourMs);

  return {dayStart, dayEnd: new Date(dayStart.getTime() + hours * hourMs)};
};

/**
 * Get the scroll offset in pixels to show the first item near the top (with small padding).
 * Use when viewing a cruise day that is not today, so the list doesn't start at day start (e.g. 3AM).
 *
 * @param items Day planner items (should be sorted by start time)
 * @param dayStart The start of the viewed day's timeline
 * @returns The scroll offset in pixels (0 if no items)
 */
const getScrollOffsetForFirstItem = (
  items: {startTime: Date}[],
  dayStart: Date,
  metrics: DayPlannerMetrics = getDayPlannerMetrics(),
): number => {
  if (items.length === 0) return 0;
  // Use first item that starts on or after dayStart (items before day boundary yield negative offset and clamp to 0).
  const firstOnOrAfterDayStart = items.find(item => item.startTime >= dayStart) ?? items[0];
  const minutesFromDayStart = (firstOnOrAfterDayStart.startTime.getTime() - dayStart.getTime()) / (1000 * 60);
  const offset = (minutesFromDayStart / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight;
  const viewOffset = metrics.rowHeight * 2;
  return Math.max(0, offset - viewOffset);
};

/**
 * Minutes of real time from the start of the viewed day to `now`, for the now-line and scroll-to-now. Elapsed time, so
 * the line is right after a clock change inside the day. Pass the apparent now of the viewed day (`getApparentNow`) to get
 * "this time of day" on a day that is not today.
 *
 * @param dayStart Start of the viewed day's timeline
 * @param dayEnd End of the viewed day's timeline
 * @param now The instant to place
 * @returns Minutes from day start, or null if outside the day
 */
export const getMinutesFromDayStartForNow = (dayStart: Date, dayEnd: Date, now: Date): number | null =>
  getMinutesIntoDay(dayStart, dayEnd, now);

/**
 * Get the scroll offset in pixels that puts a moment of the viewed day near the top, for "scroll to now".
 *
 * @param dayStart Start of the viewed day's timeline
 * @param dayEnd End of the viewed day's timeline
 * @param now The instant to scroll to: the apparent now on the viewed day
 */
const getScrollOffsetForTimeOfDay = (
  dayStart: Date,
  dayEnd: Date,
  now: Date,
  metrics: DayPlannerMetrics = getDayPlannerMetrics(),
): number => {
  const minutesFromDayStart = getMinutesFromDayStartForNow(dayStart, dayEnd, now);
  const dayMinutes = (dayEnd.getTime() - dayStart.getTime()) / (60 * 1000);
  const clamped = minutesFromDayStart === null ? 0 : Math.min(minutesFromDayStart, dayMinutes);

  const offset = (clamped / DAY_PLANNER_CONFIG.MINUTES_PER_ROW) * metrics.rowHeight;
  const viewOffset = metrics.rowHeight * 2;
  return Math.max(0, offset - viewOffset);
};

const dayPlannerContextValue: DayPlannerContextType = {
  getDayPlannerColor,
  getBackgroundColor,
  getTextColor,
  fromEvent,
  fromFez,
  buildDayPlannerItems,
  buildShutternautCalendarItems,
  calculateItemLayout,
  generateTimeSlotLabels,
  getDayBoundaries,
  getTimelineHeight,
  getItemsTimelineWindow,
  getScrollOffsetForFirstItem,
  getMinutesFromDayStartForNow,
  getScrollOffsetForTimeOfDay,
};

export const DayPlannerProvider = ({children}: PropsWithChildren) => {
  return <DayPlannerContext.Provider value={dayPlannerContextValue}>{children}</DayPlannerContext.Provider>;
};
