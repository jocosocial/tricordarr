/**
 * Rewrites Swiftarr post Markdown into what the native Markdown renderer can draw. The renderer parses
 * Markdown but knows nothing about Swiftarr's own syntax (custom emoji) or relative server paths, so those
 * become plain Markdown here before it ever sees the text. Pure string functions, no React.
 */

/** The marker Swiftarr requires at the start of a post for it to be Markdown. */
const MARKDOWN_IDENTIFIER = '<Markdown>';

/** Unicode Object Replacement Character, see stripObjectReplacementCharacters. */
const OBJECT_REPLACEMENT_CHARACTER = /￼/g;

/**
 * Parts of a Markdown document whose contents must not be rewritten: fenced code, inline code, link and
 * image destinations, autolinks, and bare URLs. Alternatives are tried in order at each position.
 */
const PROTECTED_SEGMENT =
  /(^|\n)(```|~~~)[\s\S]*?(?:\n\2[^\n]*(?=\n|$)|$)|`+[^`\n]*`+|\]\([^)\n]*\)|<[a-z][a-z0-9+.-]*:[^>\s]*>|https?:\/\/[^\s)<>]+/gi;

/** Custom emoji token, such as `:joco:`. Same alphabet as the post text parser. */
const EMOJI_TOKEN = /:[\w-]+:/g;

/** Image whose destination is a server-relative path: `![alt](/img/emoji/small/ship.png)`. */
const RELATIVE_IMAGE = /(!\[[^\]\n]*\]\()(\/[^)\s]*)(\s*(?:"[^"]*")?\s*\))/g;

export interface MarkdownEmoji {
  /** The token as typed in posts, such as `:joco:`. */
  reaction: string;
  name: string;
  uri: string;
}

/**
 * Removes the leading `<Markdown>` marker, which is not content.
 */
export const stripMarkdownIdentifier = (text: string): string => text.replace(MARKDOWN_IDENTIFIER, '').trim();

/**
 * Strips Unicode Object Replacement Characters (U+FFFC). Some clients (e.g. iOS, via Genmoji or other
 * inline attachments) leave this placeholder behind in submitted text after the actual embedded content is
 * discarded, which otherwise renders as a broken "tofu" box.
 * https://github.com/jocosocial/tricordarr/issues/545
 */
export const stripObjectReplacementCharacters = (text: string): string =>
  text.replace(OBJECT_REPLACEMENT_CHARACTER, '');

/**
 * Applies a rewrite to the prose of a Markdown document only, leaving code, link destinations and URLs
 * untouched.
 */
export const mapMarkdownProse = (markdown: string, rewrite: (prose: string) => string): string => {
  let result = '';
  let cursor = 0;
  for (const match of markdown.matchAll(PROTECTED_SEGMENT)) {
    const start = match.index ?? 0;
    result += rewrite(markdown.slice(cursor, start)) + match[0];
    cursor = start + match[0].length;
  }
  return result + rewrite(markdown.slice(cursor));
};

/**
 * Turns server-relative image paths into absolute URLs, since the renderer has no base URL to resolve
 * them against. Absolute URLs and everything else are unchanged.
 */
export const resolveRelativeImages = (markdown: string, serverUrl: string): string => {
  const base = serverUrl.replace(/\/+$/, '');
  if (!base) {
    return markdown;
  }
  return markdown.replace(RELATIVE_IMAGE, (_match, open: string, path: string, close: string) => {
    return `${open}${base}${path}${close}`;
  });
};

/**
 * Turns known custom emoji tokens into inline images, which the renderer draws at text size. Unknown tokens
 * (`:something:` that is not in the catalog) stay as typed. Skips code and link destinations.
 */
export const replaceCustomEmoji = (markdown: string, getEmoji: (token: string) => MarkdownEmoji | undefined) =>
  mapMarkdownProse(markdown, prose =>
    prose.replace(EMOJI_TOKEN, token => {
      const emoji = getEmoji(token);
      return emoji ? `![${emoji.reaction}](${emoji.uri})` : token;
    }),
  );

/**
 * Wraps each case-insensitive occurrence of a query in `==` so the renderer's highlight style draws it.
 * Matches inside code and link destinations are skipped, so the Markdown stays valid.
 */
export const highlightSearchMatches = (markdown: string, query: string): string => {
  const trimmed = query.trim();
  if (!trimmed) {
    return markdown;
  }
  const pattern = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return mapMarkdownProse(markdown, prose => prose.replace(pattern, match => `==${match}==`));
};

/**
 * Link recognition pattern for `@mentions` and `#hashtags` that are not written as Markdown links. Must be
 * valid for JavaScript, NSRegularExpression and java.util.regex, so it sticks to lookbehind of fixed length.
 * The mention shape matches ContentText: a name, optionally joined by `-`, `.`, `+` or `_`.
 */
export const MENTION_OR_HASHTAG_PATTERN = /(?<!\S)@[A-Za-z0-9]+(?:[-.+_][A-Za-z0-9]+)*|(?<!\S)#[A-Za-z0-9]+/;
