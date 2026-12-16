import {
  highlightSearchMatches,
  type MarkdownEmoji,
  MENTION_OR_HASHTAG_PATTERN,
  replaceCustomEmoji,
  resolveRelativeImages,
  stripMarkdownIdentifier,
  stripObjectReplacementCharacters,
} from '#src/Libraries/Markdown/MarkdownPreprocess';

const JOCO: MarkdownEmoji = {reaction: ':joco:', name: 'JoCo', uri: 'https://example.test/img/emoji/joco.png'};
const getEmoji = (token: string) => (token === ':joco:' ? JOCO : undefined);

describe('stripMarkdownIdentifier', () => {
  it('removes the marker and surrounding whitespace', () => {
    expect(stripMarkdownIdentifier('<Markdown>\n# Hi\n')).toBe('# Hi');
  });
});

describe('stripObjectReplacementCharacters', () => {
  it('removes U+FFFC', () => {
    expect(stripObjectReplacementCharacters('a￼b')).toBe('ab');
  });
});

describe('resolveRelativeImages', () => {
  it('prefixes a server-relative image path', () => {
    expect(resolveRelativeImages('![ship](/img/emoji/small/ship.png) text', 'https://twitarr.test/')).toBe(
      '![ship](https://twitarr.test/img/emoji/small/ship.png) text',
    );
  });

  it('keeps an image title', () => {
    expect(resolveRelativeImages('![a](/x.png "title")', 'https://twitarr.test')).toBe(
      '![a](https://twitarr.test/x.png "title")',
    );
  });

  it('leaves absolute images and relative links alone', () => {
    const text = '![a](https://other.test/x.png) [go](/forums)';
    expect(resolveRelativeImages(text, 'https://twitarr.test')).toBe(text);
  });

  it('is a no-op without a server URL', () => {
    expect(resolveRelativeImages('![a](/x.png)', '')).toBe('![a](/x.png)');
  });
});

describe('replaceCustomEmoji', () => {
  it('turns a known token into an inline image', () => {
    expect(replaceCustomEmoji('hi :joco: there', getEmoji)).toBe(`hi ![:joco:](${JOCO.uri}) there`);
  });

  it('leaves unknown tokens as typed', () => {
    expect(replaceCustomEmoji('a :nope: b', getEmoji)).toBe('a :nope: b');
  });

  it('skips inline code, fenced code and link destinations', () => {
    const text = 'use `:joco:` or\n```\n:joco:\n```\n[x](http://a.test/:joco:)';
    expect(replaceCustomEmoji(text, getEmoji)).toBe(text);
  });

  it('still rewrites prose after a protected segment', () => {
    expect(replaceCustomEmoji('`code` :joco:', getEmoji)).toBe(`\`code\` ![:joco:](${JOCO.uri})`);
  });
});

describe('highlightSearchMatches', () => {
  it('wraps case-insensitive matches', () => {
    expect(highlightSearchMatches('The Ship sails the ship', 'ship')).toBe('The ==Ship== sails the ==ship==');
  });

  it('does not touch link destinations or code', () => {
    const text = '[ship](https://ship.test) `ship`';
    expect(highlightSearchMatches(text, 'ship')).toBe('[==ship==](https://ship.test) `ship`');
  });

  it('treats the query literally', () => {
    expect(highlightSearchMatches('a.b axb', 'a.b')).toBe('==a.b== axb');
  });

  it('returns the text for a blank query', () => {
    expect(highlightSearchMatches('abc', '  ')).toBe('abc');
  });
});

describe('MENTION_OR_HASHTAG_PATTERN', () => {
  const matches = (text: string) => text.match(new RegExp(MENTION_OR_HASHTAG_PATTERN, 'g')) ?? [];

  it('matches mentions and hashtags at word starts', () => {
    expect(matches('hi @admin, see #hashtag and @a-b.c')).toEqual(['@admin', '#hashtag', '@a-b.c']);
  });

  it('ignores an at-sign inside an email address', () => {
    expect(matches('mail me@example.com')).toEqual([]);
  });
});
