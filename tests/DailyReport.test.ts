import {
  combineDailyReportDateTime,
  DAILY_REPORT_SECTIONS,
  formatDailyReportPeriod,
  getDailyReportSection,
  getDailyReportSectionText,
  splitDailyReportDateTime,
} from '#src/Libraries/DailyReport';
import type {DailyReportData} from '#src/Structs/DailyReportStructs';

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

describe('daily report period helpers', () => {
  it('formats a period with weekdays', () => {
    const start = new Date(2026, 2, 21, 17, 0).toISOString();
    const end = new Date(2026, 2, 22, 17, 0).toISOString();
    expect(formatDailyReportPeriod(start, end)).toBe('Sat 3/21, 5:00 PM - Sun 3/22, 5:00 PM');
  });

  it('combines a date and time of day', () => {
    const combined = combineDailyReportDateTime(new Date(2026, 2, 21, 3, 30, 12), {hours: 17, minutes: 5});
    expect(combined).toEqual(new Date(2026, 2, 21, 17, 5, 0, 0));
  });

  it('splits a moment back into a date and time of day', () => {
    const moment = new Date(2026, 2, 21, 17, 5);
    const {date, time} = splitDailyReportDateTime(moment.toISOString());
    expect(date).toEqual(moment);
    expect(time).toEqual({hours: 17, minutes: 5});
  });
});
