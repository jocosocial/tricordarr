import React, {useCallback, useMemo} from 'react';
import {type StyleProp, StyleSheet, type TextStyle} from 'react-native';
import {Text} from 'react-native-paper';
import type {VariantProp} from 'react-native-paper/lib/typescript/components/Typography/types';

import {Emoji} from '#src/Components/Icons/Emoji';
import {HyperlinkText} from '#src/Components/Text/HyperlinkText';
import {MarkdownText} from '#src/Components/Text/MarkdownText';
import {stripObjectReplacementCharacters} from '#src/Components/Text/MarkdownUtils';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useUserKeywordQuery} from '#src/Queries/User/UserQueries';

interface ContentTextProps {
  textStyle?: StyleProp<TextStyle>;
  text: string;
  textVariant?: VariantProp<never>;
  hashtagOnPress?: (tag: string) => void;
  mentionOnPress?: (username: string) => void;
  forceMarkdown?: boolean;
  selectable?: boolean;
}

// ChatGPT wrote this. Needed something to deal with newline characters appearing
// mid-paragraph. Wish we had pre-commit linting rules, but oh well...
// const cleanMarkdownText = (text: string) => {
//   // Split text into blocks based on double newlines
//   const blocks = text.split(/\n\n/);
//
//   const cleanedBlocks = blocks.map(block => {
//     // Check if the block contains list items
//     if (/^[-*]\s+/m.test(block)) {
//       // For blocks with list items, preserve each line starting with - or *
//       return block
//         .split('\n')
//         .map(line => {
//           // If it's a list item, keep it as is; otherwise, clean it
//           return /^[-*]\s+/.test(line) ? line : line.replace(/\n+/g, ' ');
//         })
//         .join('\n'); // Rejoin with single newline to preserve formatting
//     } else {
//       // For regular paragraphs, remove single newlines
//       return block.replace(/\n+/g, ' ');
//     }
//   });
//
//   // Join the cleaned blocks with double newlines
//   return cleanedBlocks.join('\n\n');
// };

/**
 * Text view to render content with our various filters applied. Filters such as emoji and Markdown.
 */
export const ContentText = ({
  textStyle,
  text,
  textVariant,
  hashtagOnPress,
  mentionOnPress,
  forceMarkdown,
  selectable = true,
}: ContentTextProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {getCustomEmoji} = useEmojiCatalog();
  const {theme} = useAppTheme();
  const {toRendered} = useTextScale();
  // The size this text is actually drawn at, so custom emoji in it can match: an explicit style
  // wins over the variant, and the OS applies the device's text size to both (see TextScale).
  const variantFont = theme.fonts[textVariant ?? 'default'];
  const textFontSize = toRendered(
    StyleSheet.flatten(textStyle)?.fontSize ??
      ('fontSize' in variantFont ? variantFont.fontSize : styleDefaults.fontSize),
  );
  const {data} = useUserKeywordQuery({
    keywordType: 'alertwords',
    options: {
      enabled: false,
    },
  });
  const undWords = useMemo(() => data?.keywords.map(aw => aw.toLowerCase()) || [], [data]);
  const {appConfig} = useConfig();

  const renderEmojiText = useCallback(
    (
      line: string,
      hashtagOnPressFunction: ((tag: string) => void) | undefined,
      mentionOnPressFunction: ((username: string) => void) | undefined,
      keyPrefix: number,
    ) => {
      // @TODO this is matching to much hashtag, but TBH that's not the end of the world.
      // This is some write-once-read-never nonsense
      const tokens = line.split(
        /(:[\w-]+:)|((?<!\S)@[A-Za-z0-9]+(?:[-.+_][A-Za-z0-9]+)*)|((?<!\S)#[A-Za-z0-9]+(?!\\S))/g,
      );
      return tokens.map((token, tokenIndex) => {
        const key = `${keyPrefix}-${tokenIndex}`;
        if (!token) {
          return;
        }
        const customEmoji = getCustomEmoji(token);
        if (customEmoji) {
          return <Emoji key={key} emoji={customEmoji} textFontSize={textFontSize} />;
        }
        if (hashtagOnPressFunction && token.startsWith('#')) {
          return (
            <Text key={key} style={commonStyles.linkText} onPress={() => hashtagOnPressFunction(token)}>
              {token}
            </Text>
          );
        }
        if (mentionOnPressFunction && token.startsWith('@')) {
          return (
            <Text key={key} style={commonStyles.linkText} onPress={() => mentionOnPressFunction(token)}>
              {token}
            </Text>
          );
        }
        if (appConfig.userPreferences.highlightForumAlertWords) {
          undWords.forEach(word => {
            // ChatGPT came up with this
            const regex = new RegExp(`\\b(${word})\\b`, 'gi'); // 'gi' for global and case-insensitive
            token = token.replace(regex, match => {
              return `🚨${match}🚨`;
            });
          });
        }
        return token;
      });
    },
    [appConfig.userPreferences.highlightForumAlertWords, commonStyles.linkText, getCustomEmoji, textFontSize, undWords],
  );

  const renderContentText = useCallback(
    (contentText: string) => {
      // Intentionally avoid React.Fragment here: react-native-hyperlink's Hyperlink component
      // recurses into any non-Text element (including Fragments) and reads `.props.key` on them,
      // which React 19 flags with a "`key` is not a prop" warning and can throw
      // "Cannot convert Symbol to string" when it tries to use the Fragment's type as a key.
      // A flat array of primitives/elements sidesteps that recursion entirely.
      const lines = contentText.split(/\r?\n|\r|\n/g);
      const nodes: React.ReactNode[] = [];
      lines.forEach((line, lineIndex) => {
        nodes.push(...renderEmojiText(line, hashtagOnPress, mentionOnPress, lineIndex));
        if (lineIndex < lines.length - 1) {
          nodes.push('\n');
        }
      });
      return nodes;
    },
    [hashtagOnPress, mentionOnPress, renderEmojiText],
  );

  const sanitizedText = stripObjectReplacementCharacters(text);

  const markdownIdentifier = '<Markdown>';
  if (forceMarkdown || sanitizedText.startsWith(markdownIdentifier)) {
    return (
      <MarkdownText
        text={sanitizedText}
        textStyle={textStyle}
        textVariant={textVariant}
        selectable={selectable}
        mentionOnPress={mentionOnPress}
        hashtagOnPress={hashtagOnPress}
      />
    );
  }

  /**
   * Do not implement onPress or onLongPress in this component. It's used so often in places
   * that may not be touchable/selectable that it interrupts any touchable containers.
   */
  return (
    <HyperlinkText>
      <Text variant={textVariant} style={textStyle} selectable={selectable}>
        {renderContentText(sanitizedText)}
      </Text>
    </HyperlinkText>
  );
};
