import {ImageRequireSource} from 'react-native';

/** One custom emoji as `GET /client/emoji` returns it. */
export interface CustomEmojiData {
  /// The token typed in posts and stored as a reaction, such as `:arr:`.
  reaction: string;
  /// A human-readable name, used as the emoji's accessibility label.
  name: string;
  /// Where the image lives, relative to the server.
  imageURL: string;
}

export interface CustomEmojiEntry {
  /// The image: on the server for the server's emoji, bundled with the app for an app-only one.
  source: {uri: string} | ImageRequireSource;
  /// App-only emoji render in posts like any other but are left out of pickers and emoji lists.
  secret: boolean;
  name: string;
}

/** Custom emoji keyed by token, such as `:arr:`. */
export type CustomEmojiCatalog = Record<string, CustomEmojiEntry>;

/**
 * Emoji only this app knows: easter eggs that render where they are typed in posts. Swiftarr doesn't list them or
 * accept them as reactions, so they are secret and no picker offers them.
 */
const appOnlyEmoji: Record<string, CustomEmojiEntry> = {
  ':mbta:': {source: require('#assets/emoji/small/mbta.png'), secret: true, name: 'MBTA'},
};

/**
 * An empty catalog. It has no prototype because it is indexed with arbitrary text from posts and
 * reactions: on an ordinary object, looking up `constructor` or `toString` finds an inherited
 * member and the word would be treated as an emoji.
 */
export const emptyCustomEmojiCatalog = (): CustomEmojiCatalog => Object.create(null);

/**
 * Builds the catalog from Swiftarr's answer plus the app-only emoji. The server is the only definition of the emoji
 * people can pick, so with no answer yet there are none and their tokens render as plain text. An emoji the server
 * defines takes precedence over an app-only one with the same token.
 */
export const buildCustomEmojiCatalog = (data: CustomEmojiData[] | undefined, serverUrl: string): CustomEmojiCatalog => {
  const catalog = Object.assign(emptyCustomEmojiCatalog(), appOnlyEmoji);
  for (const emoji of data ?? []) {
    try {
      catalog[emoji.reaction] = {
        source: {uri: new URL(emoji.imageURL, serverUrl).toString()},
        secret: false,
        name: emoji.name,
      };
    } catch {
      // An image URL that cannot be resolved leaves that one emoji as text rather than breaking the rest.
    }
  }
  return catalog;
};

/** The name to read out for a reaction: a custom emoji's name, or the Unicode emoji itself. */
export const reactionAccessibilityName = (catalog: CustomEmojiCatalog, reaction: string): string =>
  catalog[reaction]?.name ?? reaction;
