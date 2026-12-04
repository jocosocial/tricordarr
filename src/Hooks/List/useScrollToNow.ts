import type {FlashListRef} from '@shopify/flash-list';
import {useCallback, useEffect, useState} from 'react';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime, {calcCruiseDayTime} from '#src/Libraries/DateTime';
import {getScheduleScrollIndex} from '#src/Libraries/Schedule';
import type {EventData, FezData} from '#src/Structs/ControllerStructs';

interface UseScrollToNowOptions<T> {
  /**
   * List of schedule items (events or LFGs) to calculate scroll position from.
   */
  items: T[];
  /**
   * Reference to the FlashList component to scroll.
   */
  listRef: React.RefObject<FlashListRef<T> | null>;
  /**
   * When viewing a single cruise day (e.g. Schedule day screen), pass the selected day
   * so scroll-to-now uses current time of day on that day. Omit or 0 for "all days" / current day.
   */
  selectedCruiseDay?: number;
}

interface UseScrollToNowReturn {
  /**
   * Callback to scroll the list to the current time position.
   * Handles edge cases (start, end, middle) automatically.
   */
  scrollToNow: () => void;
  /**
   * The calculated index where "now" is in the list.
   * Updates automatically as time passes and list changes.
   */
  scrollNowIndex: number;
}

/**
 * Hook to manage scroll-to-now functionality for schedule lists.
 *
 * Calculates the current time position in a schedule list and provides
 * a callback to scroll to that position. The scroll index updates
 * automatically as time passes (minutely) and when the list changes.
 *
 * @example
 * ```tsx
 * const [items, setItems] = useState<FezData[]>([]);
 * const listRef = useRef<FlashListRef<FezData>>(null);
 *
 * const {scrollToNow, scrollNowIndex} = useScrollToNow({
 *   items,
 *   listRef,
 * });
 *
 * // Pass to ScheduleHeaderView
 * <ScheduleHeaderView
 *   selectedCruiseDay={selectedCruiseDay}
 *   setCruiseDay={handleSetCruiseDay}
 *   scrollToNow={scrollToNow}
 * />
 *
 * // Or use initialScrollIndex for initial positioning
 * <ScheduleFlatList
 *   listRef={listRef}
 *   items={items}
 *   initialScrollIndex={scrollNowIndex}
 * />
 * ```
 */
export function useScrollToNow<T extends EventData | FezData>({
  items,
  listRef,
  selectedCruiseDay,
}: UseScrollToNowOptions<T>): UseScrollToNowReturn {
  const serverProfile = useServerProfile();
  const {startDate, endDate} = useCruise();
  const {tzAtTime} = useTimeZone();
  const [scrollNowIndex, setScrollNowIndex] = useState(0);
  const minutelyUpdatingDate = useDateTime('minute');

  // Calculate scroll index for current time. When viewing a single day (selectedCruiseDay > 0),
  // use current time of day on that day so we scroll to the same time position as on today.
  useEffect(() => {
    if (items.length > 0) {
      // Use timezone-aware cruise day calculation
      const realNowDayTime = calcCruiseDayTime(minutelyUpdatingDate, startDate, endDate, tzAtTime);
      const nowDayTime =
        selectedCruiseDay != null && selectedCruiseDay > 0
          ? {cruiseDay: selectedCruiseDay, dayMinutes: realNowDayTime.dayMinutes}
          : realNowDayTime;
      // Use boat timezone at current moment for "now" reference
      const referenceTimeZoneID = tzAtTime(minutelyUpdatingDate);
      const index = getScheduleScrollIndex(nowDayTime, items, startDate, endDate, referenceTimeZoneID);
      setScrollNowIndex(index);
    }
  }, [serverProfile.portTimeZoneID, endDate, minutelyUpdatingDate, items, startDate, selectedCruiseDay, tzAtTime]);

  /**
   * Scrolls to the "now" item. Only the very top of the list uses an offset scroll. Every other
   * index, including the last item, goes through scrollToIndex so the list lands on "now" itself.
   * (scrollToEnd also scrolls past the final item to the footer, which reads as "jumped to the
   * bottom" rather than "scrolled to now".)
   */
  const scrollToNow = useCallback(() => {
    if (items.length === 0 || !listRef.current) {
      return;
    }
    // The index is state computed in an effect, so clamp it in case the list shrank since.
    const index = Math.min(scrollNowIndex, items.length - 1);
    if (index <= 0) {
      listRef.current.scrollToOffset({offset: 0, animated: true});
    } else {
      void listRef.current.scrollToIndex({
        index,
        // The viewOffset is so that we show the TimeSeparator in the view as well.
        viewOffset: 40,
        animated: true,
      });
    }
  }, [items, scrollNowIndex, listRef]);

  return {
    scrollToNow,
    scrollNowIndex,
  };
}
