import moment from 'moment-timezone';

import {DailyReportStatus} from '#src/Enums/DailyReportStatus';
import type {DailyReportCreateData, DailyReportData, DailyReportUpdateData} from '#src/Structs/DailyReportStructs';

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
 * Looks up a section's description by key. Undefined for a key that isn't a section, such as one from a stale route.
 */
export const getDailyReportSection = (key: string): DailyReportSection | undefined =>
  DAILY_REPORT_SECTIONS.find(section => section.key === key);

/**
 * True if the value is the ID of a report, which is a UUID. Checked before an ID from a route is put in a URL.
 */
export const isDailyReportID = (value: string | undefined): value is string =>
  !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/**
 * Reads one text section's value from a report.
 */
export const getDailyReportSectionText = (report: DailyReportData, key: DailyReportSectionKey): string => report[key];

/**
 * Returns the IANA time zone ID the ship is in at a moment. Matches `useTimeZone().tzAtTime`.
 */
export type ShipTimeZoneAtTime = (time?: Date) => string;

/** The time of day the server's default reporting period ends, in ship time. */
export interface DailyReportCutoff {
  hour: number;
  minute: number;
}

/** The server's cutoff when the setting can't be read: 5:00 PM ship time. */
export const DAILY_REPORT_DEFAULT_CUTOFF: DailyReportCutoff = {hour: 17, minute: 0};

/**
 * A readable reporting period with weekdays, in ship time, e.g. "Mon 3/21, 5:00 PM - Tue 3/22, 5:00 PM AST". Each end
 * shows its own zone if the period spans a time zone change.
 *
 * @param start ISO8601 start of the period.
 * @param end ISO8601 end of the period (exclusive).
 * @param tzAtTime The ship's time zone at a moment.
 */
export const formatDailyReportPeriod = (start: string, end: string, tzAtTime: ShipTimeZoneAtTime): string => {
  const describe = (iso: string) => {
    const instant = new Date(iso);
    const shipMoment = moment(instant).tz(tzAtTime(instant));
    return {text: shipMoment.format('ddd M/D, h:mm A'), zone: shipMoment.format('z')};
  };
  const from = describe(start);
  const to = describe(end);
  return from.zone === to.zone
    ? `${from.text} - ${to.text} ${to.zone}`
    : `${from.text} ${from.zone} - ${to.text} ${to.zone}`;
};

/**
 * The period the server drafts when none is given: the 24 hours ending at the most recent occurrence of the cutoff
 * time, in ship time. It never ends in the future.
 *
 * @param now The current moment.
 * @param cutoff The time of day the period ends, in ship time.
 * @param tzAtTime The ship's time zone at a moment.
 */
export const getDefaultDailyReportWindow = (
  now: Date,
  cutoff: DailyReportCutoff,
  tzAtTime: ShipTimeZoneAtTime,
): {start: Date; end: Date} => {
  const end = moment(now).tz(tzAtTime(now)).set({hour: cutoff.hour, minute: cutoff.minute, second: 0, millisecond: 0});
  if (end.isAfter(now)) {
    end.subtract(1, 'day');
  }
  return {start: end.clone().subtract(1, 'day').toDate(), end: end.toDate()};
};

/**
 * Builds the body for drafting a report. No window means the server's default period, and a blank title means the
 * server's default title.
 */
export const buildDailyReportCreateData = (title: string, window?: {start: Date; end: Date}): DailyReportCreateData => {
  const trimmed = title.trim();
  return {
    ...(trimmed ? {title: trimmed} : {}),
    ...(window ? {windowStart: window.start.toISOString(), windowEnd: window.end.toISOString()} : {}),
  };
};

/**
 * Builds the body for saving one text section. Only that section is sent.
 */
export const buildDailyReportSectionUpdate = (section: DailyReportSectionKey, text: string): DailyReportUpdateData => ({
  [section]: text,
});

/** An entry of a report's actions menu. */
export type DailyReportMenuItemKey = 'edit' | 'regenerate' | 'finalize' | 'reopen' | 'delete' | 'share' | 'help';

/**
 * The entries of a report's actions menu, in display order: the actions the report's status allows, then Share, then
 * Help.
 */
export const getDailyReportMenuItems = (status: DailyReportStatus): DailyReportMenuItemKey[] =>
  status === DailyReportStatus.draft
    ? ['edit', 'regenerate', 'finalize', 'delete', 'share', 'help']
    : ['reopen', 'share', 'help'];

/**
 * A log entry's time in ship time, e.g. "Sat 5:00 PM". Says so rather than throwing if the value isn't a moment.
 *
 * @param iso ISO8601 moment.
 * @param tzAtTime The ship's time zone at a moment.
 */
export const formatDailyReportLogTime = (iso: string, tzAtTime: ShipTimeZoneAtTime): string => {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) {
    return 'Unknown time';
  }
  return moment(instant).tz(tzAtTime(instant)).format('ddd h:mm A');
};

/**
 * Builds the body for saving a report's title and period: only what the user changed, so a save can't overwrite a
 * field someone else changed meanwhile. Moments are compared to the minute, since the pickers have no seconds.
 * Undefined if nothing changed.
 *
 * @param report The report as last loaded.
 * @param edit The title and period as edited. The dates must be valid.
 */
export const buildDailyReportDetailsUpdate = (
  report: Pick<DailyReportData, 'title' | 'windowStart' | 'windowEnd'>,
  edit: {title: string; start: Date; end: Date},
): DailyReportUpdateData | undefined => {
  const minute = (date: Date) => Math.floor(date.getTime() / 60_000);
  const title = edit.title.trim();
  const data: DailyReportUpdateData = {
    ...(title !== report.title ? {title} : {}),
    ...(minute(edit.start) !== minute(new Date(report.windowStart)) ? {windowStart: edit.start.toISOString()} : {}),
    ...(minute(edit.end) !== minute(new Date(report.windowEnd)) ? {windowEnd: edit.end.toISOString()} : {}),
  };
  return Object.keys(data).length > 0 ? data : undefined;
};
