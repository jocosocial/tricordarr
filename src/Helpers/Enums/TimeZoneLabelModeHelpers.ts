import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';

/**
 * Short label for settings UI (segmented buttons).
 */
const getLabel = (mode?: TimeZoneLabelMode) => {
  switch (mode) {
    case TimeZoneLabelMode.offset:
      return 'Offset';
    case TimeZoneLabelMode.abbreviation:
      return 'Abbrev';
    case TimeZoneLabelMode.hidden:
      return 'Hidden';
    default:
      return 'Offset';
  }
};

/**
 * Display helpers for the timezone label mode setting.
 */
export const TimeZoneLabelModeHelpers = {
  getLabel,
} as const;
