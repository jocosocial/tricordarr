import {
  getAvailableFileName,
  getDownloadFileExtension,
  getDownloadFileName,
  getDownloadSheetTitle,
  sanitizeDownloadBaseName,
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

describe('sanitizeDownloadBaseName', () => {
  it('keeps an ordinary name, including spaces and unicode', () => {
    expect(sanitizeDownloadBaseName('daily-report-friday')).toBe('daily-report-friday');
    expect(sanitizeDownloadBaseName('Caf\u00e9 Night 2')).toBe('Caf\u00e9 Night 2');
  });

  it('replaces path separators and reserved characters', () => {
    expect(sanitizeDownloadBaseName('a/b\\c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j');
  });

  it('cannot point at a parent folder or hide the file', () => {
    expect(sanitizeDownloadBaseName('../../etc/passwd')).toBe('_.._etc_passwd');
    expect(sanitizeDownloadBaseName('..')).toBe('download');
    expect(sanitizeDownloadBaseName('.hidden')).toBe('hidden');
  });

  it('replaces control characters', () => {
    expect(sanitizeDownloadBaseName('a\u0000b\nc\u007fd')).toBe('a_b_c_d');
  });

  it('falls back to download when nothing usable is left', () => {
    expect(sanitizeDownloadBaseName(undefined)).toBe('download');
    expect(sanitizeDownloadBaseName('')).toBe('download');
    expect(sanitizeDownloadBaseName('   ')).toBe('download');
    expect(sanitizeDownloadBaseName('. . .')).toBe('download');
  });

  it('caps the length', () => {
    expect(sanitizeDownloadBaseName('x'.repeat(500))).toHaveLength(100);
  });
});

describe('getDownloadFileName with an unsafe name', () => {
  it('cannot escape the folder it is written to', () => {
    const name = getDownloadFileName({baseName: '../../secret', mimeType: 'text/html', contents: ''});
    expect(name).toBe('_.._secret.html');
    expect(name).not.toContain('/');
  });

  it('uses a default name when the base name is missing', () => {
    expect(getDownloadFileName({mimeType: 'text/csv', contents: ''})).toBe('download.csv');
  });
});

describe('getAvailableFileName ignoring case', () => {
  it('treats names that differ only in case as the same file', () => {
    expect(getAvailableFileName('Report.html', new Set(['report.html']))).toBe('Report 2.html');
    expect(getAvailableFileName('report.html', new Set(['REPORT.HTML', 'report 2.html']))).toBe('report 3.html');
  });
});
