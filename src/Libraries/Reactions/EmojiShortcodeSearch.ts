import type {CustomEmoji} from '#src/Context/Contexts/EmojiCatalogContext';
import type {ShortcodeEmoji} from '#src/Libraries/Reactions/UnicodeEmoji';

/** The fewest characters after the `:` before suggestions appear, matching Slack and Discord. */
export const MIN_SHORTCODE_KEYWORD_LENGTH = 2;

/** One row of the shortcode suggestion list. */
export interface EmojiSuggestion {
  /** Unique within a result list. */
  key: string;
  /** What replaces the typed `:keyword`: the emoji character, or a custom emoji's `:name:` token. */
  insertText: string;
  /** The name shown beside the emoji, without colons. */
  shortcode: string;
  /** Set for a Unicode emoji. */
  unicode?: string;
  /** Set for a server custom emoji. */
  custom?: CustomEmoji;
}

const MAX_SUGGESTIONS = 20;

/** 0 for an exact match, 1 for a prefix match, 2 for a substring match, undefined for no match. */
const rank = (name: string, keyword: string): number | undefined => {
  if (name === keyword) {
    return 0;
  }
  if (name.startsWith(keyword)) {
    return 1;
  }
  return name.includes(keyword) ? 2 : undefined;
};

/**
 * Finds emoji for the keyword typed after a `:`. Ordered exact match, then prefix, then substring;
 * custom emoji ahead of Unicode within a tier. Nothing is returned until the keyword is long enough.
 */
export const searchEmojiShortcodes = (
  keyword: string,
  customEmoji: CustomEmoji[],
  unicode: ShortcodeEmoji[],
  limit: number = MAX_SUGGESTIONS,
): EmojiSuggestion[] => {
  const needle = keyword.toLowerCase().replace(/^:|:$/g, '');
  if (needle.length < MIN_SHORTCODE_KEYWORD_LENGTH) {
    return [];
  }
  const scored: {tier: number; kind: number; suggestion: EmojiSuggestion}[] = [];
  for (const custom of customEmoji) {
    const name = custom.reaction.replace(/:/g, '').toLowerCase();
    const tier = rank(name, needle);
    if (tier !== undefined) {
      scored.push({
        tier,
        kind: 0,
        suggestion: {key: `custom-${custom.reaction}`, insertText: custom.reaction, shortcode: name, custom},
      });
    }
  }
  for (const entry of unicode) {
    let best: {tier: number; name: string} | undefined;
    for (const name of entry.shortcodes) {
      const tier = rank(name, needle);
      if (tier !== undefined && (!best || tier < best.tier)) {
        best = {tier, name};
      }
    }
    if (best) {
      scored.push({
        tier: best.tier,
        kind: 1,
        suggestion: {
          key: `unicode-${entry.emoji}`,
          insertText: entry.emoji,
          shortcode: best.name,
          unicode: entry.emoji,
        },
      });
    }
  }
  return scored
    .sort((a, b) => a.tier - b.tier || a.kind - b.kind || a.suggestion.shortcode.length - b.suggestion.shortcode.length)
    .slice(0, limit)
    .map(item => item.suggestion);
};
