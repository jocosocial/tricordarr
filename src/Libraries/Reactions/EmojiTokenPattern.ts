import type {CustomEmoji} from '#src/Context/Contexts/EmojiCatalogContext';

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Matches the `:name:` token of any custom emoji in the catalog, and only those: an unknown `:foo:`
 * is plain text, as it is when a post is displayed. The longest names come first so a name that
 * contains another is not cut short. Undefined for an empty catalog, which has nothing to match.
 */
export const buildCustomEmojiPattern = (customEmoji: CustomEmoji[]): RegExp | undefined => {
  if (customEmoji.length === 0) {
    return undefined;
  }
  const tokens = customEmoji
    .map(emoji => emoji.reaction)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  return new RegExp(`(${tokens.join('|')})`, 'g');
};
