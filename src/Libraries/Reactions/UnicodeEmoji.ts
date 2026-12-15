/** One Unicode emoji the picker offers. */
export interface UnicodeEmoji {
  /** The emoji itself, in its fully qualified form (with any variation selector). */
  emoji: string;
  /** English name, such as "red heart". Searched, and read by screen readers. */
  label: string;
  /** English keywords, such as "love". Searched. */
  tags: string[];
}

/** The picker's Unicode emoji in one Unicode group, such as Smileys & Emotion. */
export interface UnicodeEmojiGroup {
  title: string;
  emoji: UnicodeEmoji[];
}

/** The fields of an emojibase-data entry this module reads. */
export interface EmojibaseEntry {
  emoji: string;
  hexcode?: string;
  label: string;
  tags?: string[];
  group?: number;
  order?: number;
  version: number;
}

/**
 * The newest Emoji version offered. Newer emoji draw as an empty box on older phones, and the server
 * may not accept them yet. Emoji 15.1 is drawn by iOS 17.4 and Android 15 onwards; raise this as the
 * fleet catches up.
 */
export const MAX_EMOJI_VERSION = 15.1;

/**
 * Unicode emoji groups in picker order. Group 2 holds skin tone and hair components, which are not
 * emoji on their own, so it has no title and is left out.
 */
const GROUP_TITLES: Record<number, string> = {
  0: 'Smileys & Emotion',
  1: 'People & Body',
  3: 'Animals & Nature',
  4: 'Food & Drink',
  5: 'Travel & Places',
  6: 'Activities',
  7: 'Objects',
  8: 'Symbols',
  9: 'Flags',
};

/**
 * Groups emojibase-data entries for the picker: only emoji in a titled group and no newer than
 * MAX_EMOJI_VERSION, each group in Unicode's order. Skin tone variants are not offered.
 */
export const buildUnicodeEmojiGroups = (entries: EmojibaseEntry[]): UnicodeEmojiGroup[] => {
  const byGroup = new Map<number, EmojibaseEntry[]>();
  for (const entry of entries) {
    if (entry.group === undefined || !(entry.group in GROUP_TITLES) || entry.version > MAX_EMOJI_VERSION) {
      continue;
    }
    const groupEntries = byGroup.get(entry.group);
    if (groupEntries) {
      groupEntries.push(entry);
    } else {
      byGroup.set(entry.group, [entry]);
    }
  }
  return [...byGroup.entries()]
    .sort(([a], [b]) => a - b)
    .map(([group, groupEntries]) => ({
      title: GROUP_TITLES[group],
      emoji: groupEntries
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(entry => ({emoji: entry.emoji, label: entry.label, tags: entry.tags ?? []})),
    }));
};

/** Whether an emoji's name or one of its keywords contains every word of a search. */
export const unicodeEmojiMatches = (emoji: UnicodeEmoji, words: string[]): boolean =>
  words.every(word => emoji.label.toLowerCase().includes(word) || emoji.tags.some(tag => tag.includes(word)));

/** Splits a search into lowercase words, ignoring colons so `:pirate` finds the `:pirate:` emoji too. */
export const toSearchWords = (search: string): string[] =>
  search.toLowerCase().replace(/:/g, ' ').split(/\s+/).filter(Boolean);

let unicodeEmojiGroups: Promise<UnicodeEmojiGroup[]> | undefined;

/**
 * The picker's Unicode emoji, loaded the first time the picker opens. The data is several hundred
 * kilobytes of JSON, so it is imported on demand rather than evaluated at app start.
 */
export const loadUnicodeEmojiGroups = (): Promise<UnicodeEmojiGroup[]> => {
  unicodeEmojiGroups ??= import('emojibase-data/en/data.json')
    .then(module => buildUnicodeEmojiGroups(module.default as EmojibaseEntry[]))
    .catch(error => {
      // Let the next open try again rather than keep a failed load forever.
      unicodeEmojiGroups = undefined;
      throw error;
    });
  return unicodeEmojiGroups;
};

/** A Unicode emoji with the Slack-style shortcodes that name it, such as `smile`. */
export interface ShortcodeEmoji {
  emoji: string;
  label: string;
  shortcodes: string[];
}

/** emojibase-data shortcode files map a hexcode to one shortcode or several. */
export type EmojibaseShortcodes = Record<string, string | string[]>;

/**
 * Joins emojibase-data entries to their shortcodes, applying the same group and version filters as
 * the picker so a shortcode never inserts an emoji the picker would not offer. Entries without a
 * shortcode are left out.
 */
export const buildShortcodeEmoji = (entries: EmojibaseEntry[], shortcodes: EmojibaseShortcodes): ShortcodeEmoji[] => {
  const result: ShortcodeEmoji[] = [];
  for (const entry of entries) {
    if (entry.group === undefined || !(entry.group in GROUP_TITLES) || entry.version > MAX_EMOJI_VERSION) {
      continue;
    }
    const codes = entry.hexcode ? shortcodes[entry.hexcode] : undefined;
    if (!codes) {
      continue;
    }
    result.push({
      emoji: entry.emoji,
      label: entry.label,
      shortcodes: (Array.isArray(codes) ? codes : [codes]).map(code => code.toLowerCase()),
    });
  }
  return result;
};

let shortcodeEmoji: Promise<ShortcodeEmoji[]> | undefined;

/**
 * Every Unicode emoji that has a shortcode, loaded the first time someone types `:` and two
 * characters. Like loadUnicodeEmojiGroups it is imported on demand rather than at app start.
 */
export const loadShortcodeEmoji = (): Promise<ShortcodeEmoji[]> => {
  shortcodeEmoji ??= Promise.all([
    import('emojibase-data/en/data.json'),
    import('emojibase-data/en/shortcodes/iamcal.json'),
  ])
    .then(([data, codes]) =>
      buildShortcodeEmoji(data.default as EmojibaseEntry[], codes.default as unknown as EmojibaseShortcodes),
    )
    .catch(error => {
      // Let the next keystroke try again rather than keep a failed load forever.
      shortcodeEmoji = undefined;
      throw error;
    });
  return shortcodeEmoji;
};
