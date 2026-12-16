import type {InfiniteData} from '@tanstack/react-query';
import {createContext, useContext} from 'react';

import type {EventData, FezData, FezListData} from '#src/Structs/ControllerStructs';
import type {
  DayPlannerColor,
  DayPlannerItem,
  DayPlannerItemWithLayout,
  DayPlannerThemeColors,
  TimeSlotType,
} from '#src/Types/DayPlanner';

/**
 * Configuration for the Day Planner timeline.
 */
export const DAY_PLANNER_CONFIG = {
  // Each row represents 15 minutes
  MINUTES_PER_ROW: 15,
  // Height of each 15-minute row in pixels
  ROW_HEIGHT: 25,
  // Total hours of the full-day timeline (24 hours; the overlap view fits a shorter window to its items)
  TOTAL_HOURS: 24,
  // Minimum event height to ensure visibility of short events
  MIN_EVENT_HEIGHT: 40,
  // Minimum event duration in minutes (events shorter than this will be extended for display)
  MIN_EVENT_DURATION_MINUTES: 15,
  // Slots per hour (60 / MINUTES_PER_ROW)
  SLOTS_PER_HOUR: 4,
  // Lanes that fit on screen when a timeline is expanded; more than this scroll sideways
  EXPANDED_VISIBLE_COLUMNS: 3,
} as const;

/**
 * The Day Planner's pixel geometry at a text size. The planner is a dense visual, so its text is capped at
 * PLANNER_TEXT_SCALE_MAX and the geometry grows by the same factor, keeping the same amount of text per card.
 */
export interface DayPlannerMetrics {
  /** The planner scale these were built for (1 is the base size). */
  scale: number;
  /** Height of each 15-minute row. */
  rowHeight: number;
  /** Minimum height of an event card. */
  minEventHeight: number;
  /** Width of the time label column. */
  timeColumnWidth: number;
  /** Heights from which a card shows more than a title. */
  cardHeightThresholds: {titleOnly: number; titleAndLocation: number};
}

/**
 * The Day Planner geometry for a planner scale (1 is the base size).
 *
 * @param plannerScale The text scale after the planner cap.
 */
export const getDayPlannerMetrics = (plannerScale: number = 1): DayPlannerMetrics => ({
  scale: plannerScale,
  rowHeight: DAY_PLANNER_CONFIG.ROW_HEIGHT * plannerScale,
  minEventHeight: DAY_PLANNER_CONFIG.MIN_EVENT_HEIGHT * plannerScale,
  timeColumnWidth: 60 * plannerScale,
  cardHeightThresholds: {titleOnly: 25 * plannerScale, titleAndLocation: 40 * plannerScale},
});

/** Display duration for compacted "Theme:" events on the Day Planner timeline. */
export const COMPACT_THEME_DURATION_MINUTES = 90;
/** Minutes at the bottom of a compacted theme card that fade from opaque to transparent. */
export const COMPACT_THEME_FADE_MINUTES = 30;

export interface DayPlannerContextType {
  getDayPlannerColor: (item: {
    type: 'event' | 'lfg' | 'personalEvent';
    title: string;
    eventType?: string;
  }) => DayPlannerColor;
  getBackgroundColor: (color: DayPlannerColor, colors: DayPlannerThemeColors) => string;
  getTextColor: (color: DayPlannerColor, colors: DayPlannerThemeColors) => string;
  fromEvent: (event: EventData) => DayPlannerItem;
  fromFez: (fez: FezData) => DayPlannerItem | null;
  buildDayPlannerItems: (
    eventData?: EventData[],
    lfgData?: InfiniteData<FezListData>,
    personalEventData?: InfiniteData<FezListData>,
  ) => DayPlannerItem[];
  buildShutternautCalendarItems: (eventData?: EventData[]) => DayPlannerItem[];
  calculateItemLayout: (
    items: DayPlannerItem[],
    dayStart: Date,
    dayEnd: Date,
    compactThemeEvents?: boolean,
    pinnedItemId?: string,
    metrics?: DayPlannerMetrics,
  ) => DayPlannerItemWithLayout[];
  generateTimeSlotLabels: (
    dayStart: Date,
    timeZoneID?: string,
    totalSlots?: number,
  ) => {time: Date; label: string; slotType: TimeSlotType}[];
  getDayBoundaries: (
    cruiseStartDate: Date,
    cruiseDay: number,
    enableLateDayFlip: boolean,
    timeZoneID: string,
  ) => {dayStart: Date; dayEnd: Date};
  getTimelineHeight: (totalSlots?: number, metrics?: DayPlannerMetrics) => number;
  getItemsTimelineWindow: (
    items: DayPlannerItem[],
    timeZoneID: string,
    compactThemeEvents?: boolean,
    metrics?: DayPlannerMetrics,
  ) => {dayStart: Date; dayEnd: Date} | null;
  getScrollOffsetForFirstItem: (items: {startTime: Date}[], dayStart: Date, metrics?: DayPlannerMetrics) => number;
  getMinutesFromDayStartForNow: (timeZoneID: string, dayStart: Date, now: Date) => number | null;
  getScrollOffsetForTimeOfDay: (timeZoneID: string, dayStart: Date, metrics?: DayPlannerMetrics) => number;
}

export const DayPlannerContext = createContext(<DayPlannerContextType>{});

/**
 * Day Planner domain logic: building/laying out timeline items, time slot labels, day
 * boundaries, and per-item colors. Provided as a context (rather than a plain hook) so
 * consumers get stable function references across renders - see AppImageContext.ts for
 * the full rationale. This one matters in practice: ScheduleDayPlannerScreen chains
 * `getScrollOffsetForFirstItem`/`getScrollOffsetForTimeOfDay` through `useCallback`s into
 * a further `useEffect`, so an unstable function here previously meant that effect never
 * settled.
 */
export const useDayPlanner = () => useContext(DayPlannerContext);
