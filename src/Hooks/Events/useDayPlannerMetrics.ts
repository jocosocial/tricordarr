import {useMemo} from 'react';

import {type DayPlannerMetrics, getDayPlannerMetrics} from '#src/Context/Contexts/DayPlannerContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {PLANNER_TEXT_SCALE_MAX} from '#src/Libraries/TextScale';

/**
 * The Day Planner's geometry for the app's text size. The planner's text is capped at PLANNER_TEXT_SCALE_MAX and the
 * geometry grows by the same factor, so a card holds the same amount of text at any setting.
 */
export const useDayPlannerMetrics = (): DayPlannerMetrics => {
  const {scale} = useTextScale();
  const plannerScale = Math.min(scale, PLANNER_TEXT_SCALE_MAX);
  return useMemo(() => getDayPlannerMetrics(plannerScale), [plannerScale]);
};
