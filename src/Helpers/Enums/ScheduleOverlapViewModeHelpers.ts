import {ScheduleOverlapViewMode} from '#src/Enums/ScheduleOverlapViewMode';

/**
 * Short label for settings UI (segmented buttons).
 */
const getLabel = (mode?: ScheduleOverlapViewMode) => {
  switch (mode) {
    case ScheduleOverlapViewMode.list:
      return 'List';
    case ScheduleOverlapViewMode.timeline:
      return 'Planner';
    default:
      return 'List';
  }
};

/**
 * Display helpers for the Overlapping Events view mode.
 */
export const ScheduleOverlapViewModeHelpers = {
  getLabel,
} as const;
