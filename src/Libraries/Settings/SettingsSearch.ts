import type {SettingInfo, SettingsGroup, SettingsPage} from '#src/Libraries/Settings/SettingsCatalog';

/** A page that matched, or one setting on it. */
export interface SettingsSearchResult {
  key: string;
  page: SettingsPage;
  /** Absent when the page itself matched. */
  setting?: SettingInfo;
}

/** A word this long also matches inside other words, so "zone" finds "timezone". Shorter ones match too much. */
const MIN_INNER_MATCH = 4;

/** Lowercase words, with hyphens and apostrophes dropped so "wi-fi" and "wifi" are the same word. */
const toWords = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[-'’]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Whether every query word starts a word of `text`, or is long enough to match anywhere, even across a space. */
const matchesAll = (queryWords: string[], text: string): boolean => {
  const words = toWords(text);
  const joined = words.join('');
  return queryWords.every(
    query => words.some(word => word.startsWith(query)) || (query.length >= MIN_INNER_MATCH && joined.includes(query)),
  );
};

/**
 * How well a result matches, lower being better, or undefined if it doesn't: its title first, then its title together
 * with where it is and its keywords, then its description.
 */
const rank = (queryWords: string[], title: string, context: string, description = ''): number | undefined => {
  if (toWords(title).join(' ').startsWith(queryWords.join(' '))) {
    return 0;
  }
  if (matchesAll(queryWords, title)) {
    return 1;
  }
  if (matchesAll(queryWords, `${title} ${context}`)) {
    return 2;
  }
  return matchesAll(queryWords, `${title} ${context} ${description}`) ? 3 : undefined;
};

/**
 * The pages and settings in `groups` that match everything typed, best first. Equal matches keep the order of the
 * Settings menu, with a page before its settings. A setting isn't listed when only its page's name matched, since the
 * page is already there.
 */
export const searchSettings = (groups: SettingsGroup[], query: string): SettingsSearchResult[] => {
  const queryWords = toWords(query);
  if (!queryWords.length) {
    return [];
  }
  const ranked: {result: SettingsSearchResult; rank: number}[] = [];
  const add = (result: SettingsSearchResult, resultRank: number | undefined) => {
    if (resultRank !== undefined) {
      ranked.push({result, rank: resultRank});
    }
  };
  groups.forEach(group =>
    group.pages.forEach(page => {
      const pageContext = `${group.title} ${page.keywords ?? ''}`;
      add({key: page.path, page}, rank(queryWords, page.title, pageContext, page.description));
      const pageNameMatches = matchesAll(queryWords, page.title);
      page.settings?.forEach(setting => {
        const own = `${setting.section ?? ''} ${setting.keywords ?? ''}`;
        const context = pageNameMatches ? own : `${own} ${page.title}`;
        add(
          {key: `${page.path}#${setting.id ?? setting.title}`, page, setting},
          rank(queryWords, setting.title, context, setting.description),
        );
      });
    }),
  );
  return ranked.sort((a, b) => a.rank - b.rank).map(({result}) => result);
};

/** Where a setting is, to show under its title: its page, and its group when the label needs it. */
export const settingLocation = ({page, setting}: SettingsSearchResult): string =>
  setting?.section ? `${page.title} › ${setting.section}` : page.title;
