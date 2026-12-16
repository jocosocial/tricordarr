import type {CustomEmoji} from '#src/Context/Contexts/EmojiCatalogContext';
import {buildCustomEmojiPattern} from '#src/Libraries/Reactions/EmojiTokenPattern';

const custom = (reaction: string): CustomEmoji => ({reaction, name: reaction, uri: 'x'});

describe('buildCustomEmojiPattern', () => {
  it('has nothing to match for an empty catalog', () => {
    expect(buildCustomEmojiPattern([])).toBeUndefined();
  });

  it('splits text around known tokens only, in one capture group', () => {
    const pattern = buildCustomEmojiPattern([custom(':arr:'), custom(':back-deck-juice:')]);
    expect('hi :arr: and :nope: :back-deck-juice:!'.split(pattern!)).toEqual([
      'hi ',
      ':arr:',
      ' and :nope: ',
      ':back-deck-juice:',
      '!',
    ]);
  });

  it('prefers the longer of two names that share a start', () => {
    const pattern = buildCustomEmojiPattern([custom(':die:'), custom(':die-ship:')]);
    expect(':die-ship:'.split(pattern!)).toEqual(['', ':die-ship:', '']);
  });
});
