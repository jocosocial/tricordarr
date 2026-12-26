import {isKaraokeSearchAllowed} from '#src/Libraries/Karaoke/KaraokeSearch';

describe('isKaraokeSearchAllowed', () => {
  it('allows three or more characters', () => {
    expect(isKaraokeSearchAllowed('coulton')).toBe(true);
    expect(isKaraokeSearchAllowed('abc')).toBe(true);
  });

  it('allows a single character and #', () => {
    expect(isKaraokeSearchAllowed('a')).toBe(true);
    expect(isKaraokeSearchAllowed('#')).toBe(true);
  });

  it('refuses two characters and an empty search', () => {
    expect(isKaraokeSearchAllowed('ab')).toBe(false);
    expect(isKaraokeSearchAllowed('')).toBe(false);
    expect(isKaraokeSearchAllowed(undefined)).toBe(false);
  });

  it('judges the search without surrounding spaces', () => {
    expect(isKaraokeSearchAllowed('  a  ')).toBe(true);
    expect(isKaraokeSearchAllowed(' ab ')).toBe(false);
    expect(isKaraokeSearchAllowed('   ')).toBe(false);
  });
});
