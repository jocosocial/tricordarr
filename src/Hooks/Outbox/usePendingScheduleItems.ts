import {useMemo} from 'react';

import {useOutbox, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useCalcCruiseDayTime} from '#src/Hooks/Time/useCalcCruiseDayTime';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getPendingScheduleItems, type PendingScheduleItem} from '#src/Libraries/Outbox/OutboxSchedule';

const NO_ITEMS: PendingScheduleItem[] = [];

/**
 * The current session's unsent items that belong on the schedule, live.
 * @param cruiseDay 1-based cruise day to keep, or undefined for every day.
 * @param enabled False returns nothing, for a list that is not showing this kind of content.
 */
export const usePendingScheduleItems = (cruiseDay: number | undefined, enabled: boolean = true) => {
  const {items} = useOutbox();
  const calcDayTime = useCalcCruiseDayTime();
  const {zones} = useTimeZone();
  const now = useDateTime('minute');
  const automatic = usePendingContentEnabled();

  // The time helpers are new functions on every render, so the result is recomputed each time (the outbox
  // is a handful of items) and then held to one array for as long as its content is the same. Lists that
  // take it as a prop or a dependency would otherwise re-render on every render of their screen.
  const signature =
    enabled && items.length > 0
      ? JSON.stringify(getPendingScheduleItems(items, {cruiseDay, calcDayTime, zones, now, automatic}))
      : '';
  return useMemo(() => (signature ? (JSON.parse(signature) as PendingScheduleItem[]) : NO_ITEMS), [signature]);
};
