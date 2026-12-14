import {parseSchedSessionExport} from '#src/Libraries/Admin/SchedSessionExport';

describe('parseSchedSessionExport', () => {
  it('returns the sessions of a JSON array', () => {
    expect(parseSchedSessionExport('[{"id":"a"},{"id":"b"}]')).toEqual([{id: 'a'}, {id: 'b'}]);
  });

  it('accepts an empty array', () => {
    expect(parseSchedSessionExport('[]')).toEqual([]);
  });

  it('ignores surrounding whitespace', () => {
    expect(parseSchedSessionExport('  \n[{"id":"a"}]\n ')).toEqual([{id: 'a'}]);
  });

  it('rejects an empty string', () => {
    expect(parseSchedSessionExport('')).toBeUndefined();
  });

  it('rejects text that is not JSON', () => {
    expect(parseSchedSessionExport('BEGIN:VCALENDAR')).toBeUndefined();
  });

  it('rejects JSON that is not an array', () => {
    expect(parseSchedSessionExport('{"id":"a"}')).toBeUndefined();
    expect(parseSchedSessionExport('"text"')).toBeUndefined();
    expect(parseSchedSessionExport('null')).toBeUndefined();
  });
});
