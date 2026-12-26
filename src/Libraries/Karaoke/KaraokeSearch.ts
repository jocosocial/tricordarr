/**
 * Whether Swiftarr accepts a karaoke search string: three or more characters, a single character, or `#` (songs that
 * start with a digit). Anything else is refused by the server, so the client does not send it.
 */
export const isKaraokeSearchAllowed = (search: string | undefined): boolean => {
  const trimmed = search?.trim() ?? '';
  return trimmed.length >= 3 || trimmed.length === 1 || trimmed === '#';
};

/** Which songs the library shows: every song that matches the search, or only the viewer's favorites. */
export type KaraokeLibraryFilter = 'all' | 'favorites';
