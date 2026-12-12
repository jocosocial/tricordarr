import {DailyReportStatus} from '#src/Enums/DailyReportStatus';
import {
  buildDailyReportCreateData,
  buildDailyReportSectionUpdate,
  combineDailyReportDateTime,
  DAILY_REPORT_DEFAULT_CUTOFF,
  DAILY_REPORT_SECTIONS,
  formatDailyReportPeriod,
  getDailyReportMenuItems,
  getDailyReportSection,
  getDailyReportSectionText,
  getDefaultDailyReportWindow,
  splitDailyReportDateTime,
} from '#src/Libraries/DailyReport';
import {
  ADMIN_DAILY_REPORTS_ENDPOINT,
  getAdminDailyReportEndpoint,
  getAdminDailyReportHtmlEndpoint,
  getDailyReportCacheKeys,
} from '#src/Queries/Admin/AdminCacheKeys';
import type {DailyReportData} from '#src/Structs/DailyReportStructs';

// Jest runs in UTC, so every device reading below differs from ship time on purpose.
const ast = () => 'America/Puerto_Rico';

describe('DAILY_REPORT_SECTIONS', () => {
  it('lists the twelve sections once each', () => {
    const keys = DAILY_REPORT_SECTIONS.map(s => s.key);
    expect(keys).toHaveLength(12);
    expect(new Set(keys).size).toBe(12);
  });

  it('marks exactly the sections the server leaves for people as free-form', () => {
    const freeForm = DAILY_REPORT_SECTIONS.filter(s => !s.drafted).map(s => s.key);
    expect(freeForm.sort()).toEqual(['escalations', 'funStats', 'helpDesk', 'jocoActions', 'processNotes', 'uptime']);
  });

  it('looks a section up by key', () => {
    expect(getDailyReportSection('helpDesk').label).toBe('Help desk');
  });

  it('reads a section value from a report', () => {
    const report = {uptime: 'No interruptions.'} as DailyReportData;
    expect(getDailyReportSectionText(report, 'uptime')).toBe('No interruptions.');
  });
});

describe('formatDailyReportPeriod', () => {
  it('formats a period in ship time with weekdays and one zone', () => {
    expect(formatDailyReportPeriod('2026-03-21T21:00:00.000Z', '2026-03-22T21:00:00.000Z', ast)).toBe(
      'Sat 3/21, 5:00 PM - Sun 3/22, 5:00 PM AST',
    );
  });

  it('shows each end with its own zone when the ship changes zones mid-period', () => {
    const changeAt = Date.parse('2026-03-22T00:00:00.000Z');
    const tzAtTime = (time?: Date) =>
      (time?.getTime() ?? 0) < changeAt ? 'America/Los_Angeles' : 'America/Puerto_Rico';
    expect(formatDailyReportPeriod('2026-03-21T21:00:00.000Z', '2026-03-22T21:00:00.000Z', tzAtTime)).toBe(
      'Sat 3/21, 2:00 PM PDT - Sun 3/22, 5:00 PM AST',
    );
  });
});

describe('combineDailyReportDateTime', () => {
  it('reads the picked day and time as ship time, not device time', () => {
    const picked = new Date(2026, 2, 21);
    expect(combineDailyReportDateTime(picked, {hours: 17, minutes: 0}, ast).toISOString()).toBe(
      '2026-03-21T21:00:00.000Z',
    );
  });

  it('uses the zone the ship is in at the resulting moment', () => {
    const changeAt = Date.parse('2026-03-21T12:00:00.000Z');
    const tzAtTime = (time?: Date) =>
      (time?.getTime() ?? 0) < changeAt ? 'America/Los_Angeles' : 'America/Puerto_Rico';
    const time = {hours: 17, minutes: 0};
    // Before the change the ship keeps Pacific time, after it Atlantic.
    expect(combineDailyReportDateTime(new Date(2026, 2, 20), time, tzAtTime).toISOString()).toBe(
      '2026-03-21T00:00:00.000Z',
    );
    expect(combineDailyReportDateTime(new Date(2026, 2, 21), time, tzAtTime).toISOString()).toBe(
      '2026-03-21T21:00:00.000Z',
    );
  });

  it('moves a reading skipped by a clock change to the next valid minute', () => {
    const newYork = () => 'America/New_York';
    // 2:30 AM does not exist on 2026-03-08 in New York.
    const result = combineDailyReportDateTime(new Date(2026, 2, 8), {hours: 2, minutes: 30}, newYork);
    expect(result.toISOString()).toBe('2026-03-08T07:30:00.000Z');
  });
});

describe('splitDailyReportDateTime', () => {
  it('splits a moment into its ship-time day and time of day', () => {
    const {date, time} = splitDailyReportDateTime('2026-03-21T21:00:00.000Z', ast);
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 21]);
    expect(time).toEqual({hours: 17, minutes: 0});
  });

  it('uses the ship-time day when it differs from the UTC day', () => {
    const {date, time} = splitDailyReportDateTime('2026-03-22T02:30:00.000Z', ast);
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 21]);
    expect(time).toEqual({hours: 22, minutes: 30});
  });

  it('round-trips through combine', () => {
    const iso = '2026-03-21T21:15:00.000Z';
    const {date, time} = splitDailyReportDateTime(iso, ast);
    expect(combineDailyReportDateTime(date, time, ast).toISOString()).toBe(iso);
  });
});

describe('getDefaultDailyReportWindow', () => {
  it('ends at the most recent occurrence of a 9 AM cutoff', () => {
    // 11:00 AM ship time.
    const {start, end} = getDefaultDailyReportWindow(new Date('2026-03-21T15:00:00.000Z'), {hour: 9, minute: 0}, ast);
    expect(end.toISOString()).toBe('2026-03-21T13:00:00.000Z');
    expect(start.toISOString()).toBe('2026-03-20T13:00:00.000Z');
  });

  it('ends the day before when the cutoff has not happened yet today', () => {
    // 8:00 AM ship time, an hour before the cutoff.
    const {start, end} = getDefaultDailyReportWindow(new Date('2026-03-21T12:00:00.000Z'), {hour: 9, minute: 0}, ast);
    expect(end.toISOString()).toBe('2026-03-20T13:00:00.000Z');
    expect(start.toISOString()).toBe('2026-03-19T13:00:00.000Z');
  });

  it('with the usual 5 PM cutoff at 11 AM ends at 5 PM yesterday, never in the future', () => {
    const now = new Date('2026-03-21T15:00:00.000Z');
    const {start, end} = getDefaultDailyReportWindow(now, DAILY_REPORT_DEFAULT_CUTOFF, ast);
    expect(end.toISOString()).toBe('2026-03-20T21:00:00.000Z');
    expect(start.toISOString()).toBe('2026-03-19T21:00:00.000Z');
    expect(end.getTime()).toBeLessThanOrEqual(now.getTime());
  });

  it('honors the cutoff minute', () => {
    const {end} = getDefaultDailyReportWindow(new Date('2026-03-21T15:00:00.000Z'), {hour: 9, minute: 30}, ast);
    expect(end.toISOString()).toBe('2026-03-21T13:30:00.000Z');
  });
});

describe('request bodies', () => {
  it('drafts with an empty body for the default period and title', () => {
    expect(buildDailyReportCreateData('   ')).toEqual({});
  });

  it('sends a trimmed title', () => {
    expect(buildDailyReportCreateData('  Monday  ')).toEqual({title: 'Monday'});
  });

  it('sends both ends of a custom period as ISO8601', () => {
    const window = {start: new Date('2026-03-20T21:00:00.000Z'), end: new Date('2026-03-21T21:00:00.000Z')};
    expect(buildDailyReportCreateData('', window)).toEqual({
      windowStart: '2026-03-20T21:00:00.000Z',
      windowEnd: '2026-03-21T21:00:00.000Z',
    });
  });

  it('saves one section by sending only that section', () => {
    expect(buildDailyReportSectionUpdate('content', 'New text.')).toEqual({content: 'New text.'});
  });
});

describe('getDailyReportMenuItems', () => {
  it('gives a draft its editing actions, then Share, then Help', () => {
    expect(getDailyReportMenuItems(DailyReportStatus.draft)).toEqual([
      'edit',
      'regenerate',
      'finalize',
      'delete',
      'share',
      'help',
    ]);
  });

  it('gives a final report only Reopen, Share and Help', () => {
    expect(getDailyReportMenuItems(DailyReportStatus.final)).toEqual(['reopen', 'share', 'help']);
  });

  it('puts Help last and Share just before it for every status', () => {
    for (const status of Object.values(DailyReportStatus)) {
      const items = getDailyReportMenuItems(status);
      expect(items[items.length - 1]).toBe('help');
      expect(items[items.length - 2]).toBe('share');
    }
  });
});

describe('daily report cache keys', () => {
  it('builds the endpoints', () => {
    expect(getAdminDailyReportEndpoint('abc')).toBe('/admin/dailyreport/abc');
    expect(getAdminDailyReportHtmlEndpoint('abc')).toBe('/admin/dailyreport/abc/html');
  });

  it('invalidates only the list when no report is given', () => {
    expect(getDailyReportCacheKeys()).toEqual([[ADMIN_DAILY_REPORTS_ENDPOINT]]);
  });

  it('invalidates the list and the one report when a report is given', () => {
    expect(getDailyReportCacheKeys('abc')).toEqual([[ADMIN_DAILY_REPORTS_ENDPOINT], ['/admin/dailyreport/abc']]);
  });
});
