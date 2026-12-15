import data from 'emojibase-data/en/data.json';
import iamcal from 'emojibase-data/en/shortcodes/iamcal.json';

import type {CustomEmoji} from '#src/Context/Contexts/EmojiCatalogContext';
import {searchEmojiShortcodes} from '#src/Libraries/Reactions/EmojiShortcodeSearch';
import {
  buildShortcodeEmoji,
  type EmojibaseEntry,
  type EmojibaseShortcodes,
  type ShortcodeEmoji,
} from '#src/Libraries/Reactions/UnicodeEmoji';

const unicode: ShortcodeEmoji[] = [
  {emoji: '😄', label: 'grinning face with smiling eyes', shortcodes: ['smile']},
  {emoji: '😊', label: 'smiling face', shortcodes: ['blush', 'smiley_eyes']},
  {emoji: '🙂', label: 'slightly smiling face', shortcodes: ['slightly_smiling_face']},
];
const custom: CustomEmoji[] = [{reaction: ':smilebuffet:', name: 'smilebuffet', uri: 'x'}];

describe('searchEmojiShortcodes', () => {
  it('returns nothing under two characters', () => {
    expect(searchEmojiShortcodes('s', custom, unicode)).toEqual([]);
    expect(searchEmojiShortcodes('', custom, unicode)).toEqual([]);
  });

  it('ranks exact, then prefix, then substring, custom first within a tier', () => {
    const result = searchEmojiShortcodes('smile', custom, unicode);
    expect(result.map(r => r.insertText)).toEqual(['😄', ':smilebuffet:', '😊']);
  });

  it('matches case-insensitively and inserts the custom token', () => {
    const [first] = searchEmojiShortcodes('SMILEB', custom, unicode);
    expect(first.insertText).toBe(':smilebuffet:');
    expect(first.custom).toBe(custom[0]);
  });

  it('finds common emoji in the real data', () => {
    const real = buildShortcodeEmoji(data as EmojibaseEntry[], iamcal as unknown as EmojibaseShortcodes);
    expect(searchEmojiShortcodes('smile', [], real).map(r => r.insertText)).toContain('😄');
    expect(searchEmojiShortcodes('thu', [], real).map(r => r.insertText)).toContain('👍');
  });
});
