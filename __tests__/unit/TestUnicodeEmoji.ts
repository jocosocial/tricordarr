import emojibaseData from 'emojibase-data/en/data.json';

import {
  buildUnicodeEmojiGroups,
  type EmojibaseEntry,
  MAX_EMOJI_VERSION,
  toSearchWords,
  unicodeEmojiMatches,
} from '#src/Libraries/Reactions/UnicodeEmoji';

const entry = (overrides: Partial<EmojibaseEntry>): EmojibaseEntry => ({
  emoji: '😀',
  label: 'grinning face',
  tags: ['face', 'grin'],
  group: 0,
  order: 1,
  version: 1,
  ...overrides,
});

describe('buildUnicodeEmojiGroups', () => {
  it('groups emoji in Unicode group and emoji order', () => {
    const groups = buildUnicodeEmojiGroups([
      entry({emoji: '🐶', label: 'dog face', group: 3, order: 5}),
      entry({emoji: '😃', label: 'grinning face with big eyes', order: 2}),
      entry({emoji: '😀', order: 1}),
    ]);
    expect(groups.map(group => group.title)).toEqual(['Smileys & Emotion', 'Animals & Nature']);
    expect(groups[0].emoji.map(emoji => emoji.emoji)).toEqual(['😀', '😃']);
  });

  it('leaves out components, ungrouped entries and emoji newer than phones draw', () => {
    const groups = buildUnicodeEmojiGroups([
      entry({emoji: '🏻', label: 'light skin tone', group: 2}),
      entry({emoji: '🇦', label: 'regional indicator A', group: undefined}),
      entry({emoji: '🫩', label: 'face with bags under eyes', version: MAX_EMOJI_VERSION + 1}),
      entry({}),
    ]);
    expect(groups.flatMap(group => group.emoji.map(emoji => emoji.emoji))).toEqual(['😀']);
  });
});

describe('emoji search', () => {
  const heart = {emoji: '❤️', label: 'red heart', tags: ['love', 'heart']};

  it('matches every word against the name or a keyword', () => {
    expect(unicodeEmojiMatches(heart, toSearchWords('Red'))).toBe(true);
    expect(unicodeEmojiMatches(heart, toSearchWords('love'))).toBe(true);
    expect(unicodeEmojiMatches(heart, toSearchWords('red love'))).toBe(true);
    expect(unicodeEmojiMatches(heart, toSearchWords('red dog'))).toBe(false);
  });

  it('ignores colons and extra spaces', () => {
    expect(toSearchWords('  :Pirate: ')).toEqual(['pirate']);
    expect(toSearchWords('')).toEqual([]);
  });
});

describe('the bundled emoji data', () => {
  it('offers the common picks in the exact form the server stores', () => {
    const groups = buildUnicodeEmojiGroups(emojibaseData as EmojibaseEntry[]);
    const all = groups.flatMap(group => group.emoji.map(emoji => emoji.emoji));
    expect(groups.map(group => group.title)).not.toContain(undefined);
    for (const emoji of ['👍', '❤️', '😆', '😂', '🎉', '👀', '✅']) {
      expect(all).toContain(emoji);
    }
  });
});
