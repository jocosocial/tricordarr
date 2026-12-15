import {useEffect, useMemo, useState} from 'react';

import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {
  type EmojiSuggestion,
  MIN_SHORTCODE_KEYWORD_LENGTH,
  searchEmojiShortcodes,
} from '#src/Libraries/Reactions/EmojiShortcodeSearch';
import {loadShortcodeEmoji, type ShortcodeEmoji} from '#src/Libraries/Reactions/UnicodeEmoji';

/**
 * Emoji suggestions for the text typed after a `:` in a composer. Loads the Unicode shortcode data
 * the first time the keyword is long enough to search, and searches it together with the server's
 * custom emoji. Empty until the keyword is long enough.
 */
export const useEmojiShortcodeSuggestions = (keyword: string | undefined): EmojiSuggestion[] => {
  const {customEmoji} = useEmojiCatalog();
  const [unicode, setUnicode] = useState<ShortcodeEmoji[]>([]);
  const active = keyword !== undefined && keyword.length >= MIN_SHORTCODE_KEYWORD_LENGTH;

  useEffect(() => {
    if (!active) {
      return;
    }
    let cancelled = false;
    loadShortcodeEmoji()
      .then(loaded => {
        if (!cancelled) {
          setUnicode(loaded);
        }
      })
      // The load is retried on the next keystroke; custom emoji still work meanwhile.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  return useMemo(
    () => (active ? searchEmojiShortcodes(keyword, customEmoji, unicode) : []),
    [active, keyword, customEmoji, unicode],
  );
};
