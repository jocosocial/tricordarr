import React, {useMemo} from 'react';
import type {StyleProp, TextStyle} from 'react-native';
import {EnrichedMarkdownText} from 'react-native-enriched-markdown';
import type {VariantProp} from 'react-native-paper/lib/typescript/components/Typography/types';

import {stripMarkdownIdentifier, useMarkdownLinkHandler, useMarkdownStyles} from '#src/Components/Text/MarkdownUtils';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {
  highlightSearchMatches,
  MENTION_OR_HASHTAG_PATTERN,
  replaceCustomEmoji,
  resolveRelativeImages,
} from '#src/Libraries/Markdown/MarkdownPreprocess';

interface MarkdownTextProps {
  text: string;
  textStyle?: StyleProp<TextStyle>;
  textVariant?: VariantProp<never>;
  selectable?: boolean;
  /** Called with a recognized `@mention`. Without it, mentions stay plain text. */
  mentionOnPress?: (username: string) => void;
  /** Called with a recognized `#hashtag`. Without it, hashtags stay plain text. */
  hashtagOnPress?: (tag: string) => void;
  /** Text to mark wherever it appears in the content. */
  searchQuery?: string;
}

// Module-level so the native view is not sent a new prop object on every render.
const MD4C_FLAGS = {highlight: true};
const LINK_RECOGNITION = {text: MENTION_OR_HASHTAG_PATTERN};

/**
 * Draws post Markdown as native text, with the app's theme, link handling, custom emoji and, when the
 * caller supplies handlers, tappable mentions and hashtags.
 */
export const MarkdownText = ({
  text,
  textStyle,
  textVariant,
  selectable = true,
  mentionOnPress,
  hashtagOnPress,
  searchQuery,
}: MarkdownTextProps) => {
  const handleLinkPress = useMarkdownLinkHandler({mentionOnPress, hashtagOnPress});
  const markdownStyle = useMarkdownStyles(textStyle, textVariant);
  const {getCustomEmoji} = useEmojiCatalog();
  const {serverUrl} = useSwiftarrQueryClient();

  const markdown = useMemo(() => {
    let processed = stripMarkdownIdentifier(text);
    processed = resolveRelativeImages(processed, serverUrl);
    processed = replaceCustomEmoji(processed, getCustomEmoji);
    return searchQuery ? highlightSearchMatches(processed, searchQuery) : processed;
  }, [getCustomEmoji, searchQuery, serverUrl, text]);

  return (
    <EnrichedMarkdownText
      markdown={markdown}
      flavor={'github'}
      markdownStyle={markdownStyle}
      onLinkPress={handleLinkPress}
      selectable={selectable}
      enableTaskListItemToggle={false}
      md4cFlags={MD4C_FLAGS}
      linkRecognition={mentionOnPress || hashtagOnPress ? LINK_RECOGNITION : undefined}
    />
  );
};
