import {createContext, useContext} from 'react';

/** A custom emoji from the server's catalog, ready to draw. */
export interface CustomEmoji {
  /** The token typed in posts and stored as a reaction, such as `:arr:`. */
  reaction: string;
  /** Human-readable name, read by screen readers instead of the token. */
  name: string;
  /** The image: its file in the disk cache once downloaded, otherwise its URL on the server. */
  uri: string;
}

export interface EmojiCatalogContextType {
  /** Every custom emoji, in the server's order. Empty until the catalog has loaded once. */
  customEmoji: CustomEmoji[];
  /** The custom emoji for a token, or undefined for anything else (plain words, Unicode emoji). */
  getCustomEmoji: (token: string) => CustomEmoji | undefined;
  /** What a screen reader should say for a reaction: a custom emoji's name, or the emoji itself. */
  getReactionName: (reaction: string) => string;
}

export const EmojiCatalogContext = createContext<EmojiCatalogContextType>({
  customEmoji: [],
  getCustomEmoji: () => undefined,
  getReactionName: reaction => reaction,
});

/**
 * Swiftarr's custom emoji catalog, shared by post text, reaction badges, pickers and Help. Provided
 * once by EmojiCatalogProvider, so a long thread does not hold a query observer per post.
 */
export const useEmojiCatalog = () => useContext(EmojiCatalogContext);
