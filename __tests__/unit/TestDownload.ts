import {
  getAvailableFileName,
  getDownloadFileExtension,
  getDownloadFileName,
  getDownloadSheetTitle,
} from '#src/Libraries/Download';

describe('getDownloadFileExtension', () => {
  it('maps mime types to file extensions', () => {
    expect(getDownloadFileExtension('text/csv')).toBe('csv');
    expect(getDownloadFileExtension('text/calendar')).toBe('ics');
    expect(getDownloadFileExtension('text/vcard')).toBe('vcf');
    expect(getDownloadFileExtension('text/plain')).toBe('txt');
    expect(getDownloadFileExtension('text/html')).toBe('html');
  });

  it('falls back to txt for unknown mime types', () => {
    expect(getDownloadFileExtension('application/x-totally-made-up')).toBe('txt');
  });
});

describe('getDownloadFileName', () => {
  it('appends the mime extension to the basename', () => {
    expect(
      getDownloadFileName({
        baseName: 'event_feedback_reports',
        mimeType: 'text/csv',
        contents: '',
      }),
    ).toBe('event_feedback_reports.csv');
    expect(
      getDownloadFileName({
        baseName: 'calendarevent',
        mimeType: 'text/calendar',
        contents: '',
      }),
    ).toBe('calendarevent.ics');
    expect(
      getDownloadFileName({
        baseName: 'daily-report-friday',
        mimeType: 'text/html',
        contents: '',
      }),
    ).toBe('daily-report-friday.html');
  });
});

describe('getDownloadSheetTitle', () => {
  it('uses the content title when provided', () => {
    expect(
      getDownloadSheetTitle({
        title: 'Download Logs',
        baseName: 'logs',
        mimeType: 'text/plain',
        contents: '',
      }),
    ).toBe('Download Logs');
  });

  it('falls back to Download when title is missing', () => {
    expect(getDownloadSheetTitle()).toBe('Download');
    expect(
      getDownloadSheetTitle({
        baseName: 'file',
        mimeType: 'text/plain',
        contents: '',
      }),
    ).toBe('Download');
  });
});

describe('getAvailableFileName', () => {
  it('keeps a name that is free', () => {
    expect(getAvailableFileName('report.html', new Set())).toBe('report.html');
    expect(getAvailableFileName('report.html', new Set(['other.html']))).toBe('report.html');
  });

  it('numbers a name that is taken, before the extension', () => {
    expect(getAvailableFileName('report.html', new Set(['report.html']))).toBe('report 2.html');
  });

  it('skips numbers that are also taken', () => {
    const taken = new Set(['report.html', 'report 2.html', 'report 3.html']);
    expect(getAvailableFileName('report.html', taken)).toBe('report 4.html');
  });

  it('only splits at the last dot', () => {
    expect(getAvailableFileName('a.b.csv', new Set(['a.b.csv']))).toBe('a.b 2.csv');
  });

  it('numbers a name with no extension', () => {
    expect(getAvailableFileName('notes', new Set(['notes']))).toBe('notes 2');
  });
});
