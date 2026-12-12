import {format} from 'date-fns';

import type {DailyReportData} from '#src/Structs/DailyReportStructs';

/** Keys of the report's text sections, in the order of the contract's list. */
export type DailyReportSectionKey =
  | 'uptime'
  | 'accounts'
  | 'content'
  | 'features'
  | 'moderation'
  | 'escalations'
  | 'helpDesk'
  | 'regCodesAndFlags'
  | 'communitySupport'
  | 'jocoActions'
  | 'funStats'
  | 'processNotes';

/** Describes one text section of a daily report. */
export interface DailyReportSection {
  key: DailyReportSectionKey;
  /** Heading, matching the server's export. */
  label: string;
  /** True if the server drafts this section (and Regenerate overwrites it); false if only a person writes it. */
  drafted: boolean;
}

/** Short label for a section the server drafts. */
export const DAILY_REPORT_DRAFTED_LABEL = 'Auto-generated section';

/** Short label for a section only a person writes. */
export const DAILY_REPORT_FREE_FORM_LABEL = 'Human written';

/** Hint shown under a server-drafted section. Matches the site's editor. */
export const DAILY_REPORT_DRAFTED_HINT = 'Drafted by the server. Edit freely; Regenerate will overwrite it.';

/** Hint shown under a section only a person writes. Matches the site's editor. */
export const DAILY_REPORT_FREE_FORM_HINT = 'Write this one yourself.';

/** The report's text sections in display order, with the headings the server's HTML export uses. */
export const DAILY_REPORT_SECTIONS: readonly DailyReportSection[] = [
  {key: 'uptime', label: 'Uptime', drafted: false},
  {key: 'accounts', label: 'Accounts', drafted: true},
  {key: 'content', label: 'Content', drafted: true},
  {key: 'features', label: 'Features disabled or restricted', drafted: true},
  {key: 'moderation', label: 'Moderation actions', drafted: true},
  {key: 'escalations', label: 'Escalations', drafted: false},
  {key: 'helpDesk', label: 'Help desk', drafted: false},
  {key: 'regCodesAndFlags', label: 'Registration-code lookups and feature-flag changes', drafted: true},
  {key: 'communitySupport', label: 'Community Support', drafted: true},
  {key: 'jocoActions', label: 'Needing JoCo Cruise action before the next report', drafted: false},
  {key: 'funStats', label: 'Fun stats', drafted: false},
  {key: 'processNotes', label: 'Process improvement notes', drafted: false},
];

/** Longest any one text section may be, in characters. Matches the server's limit. */
export const DAILY_REPORT_MAX_SECTION_LENGTH = 20_000;

/** Longest a report title may be, in characters. Matches the server's limit. */
export const DAILY_REPORT_MAX_TITLE_LENGTH = 100;

/**
 * Looks up a section's description by key.
 */
export const getDailyReportSection = (key: DailyReportSectionKey): DailyReportSection => {
  const section = DAILY_REPORT_SECTIONS.find(s => s.key === key);
  if (!section) {
    throw new Error(`Unknown daily report section: ${key}`);
  }
  return section;
};

/**
 * Reads one text section's value from a report.
 */
export const getDailyReportSectionText = (report: DailyReportData, key: DailyReportSectionKey): string => report[key];

/**
 * A readable reporting period with weekdays, e.g. "Mon 3/21, 5:00 PM - Tue 3/22, 5:00 PM". Shown in the
 * device's time zone, which follows ship time onboard.
 *
 * @param start ISO8601 start of the period.
 * @param end ISO8601 end of the period (exclusive).
 */
export const formatDailyReportPeriod = (start: string, end: string): string => {
  const pattern = 'EEE M/d, h:mm a';
  return `${format(new Date(start), pattern)} - ${format(new Date(end), pattern)}`;
};

/** A time of day as the form's time picker holds it. */
export interface DailyReportTimeOfDay {
  hours: number;
  minutes: number;
}

/**
 * Combines a calendar date and a time of day into one moment, in the device's time zone (which follows ship time onboard).
 */
export const combineDailyReportDateTime = (date: Date, time: DailyReportTimeOfDay): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), time.hours, time.minutes, 0, 0);

/**
 * Splits an ISO8601 moment into the calendar date and time of day the form's pickers hold, in the device's time zone.
 */
export const splitDailyReportDateTime = (iso: string): {date: Date; time: DailyReportTimeOfDay} => {
  const moment = new Date(iso);
  return {date: moment, time: {hours: moment.getHours(), minutes: moment.getMinutes()}};
};
