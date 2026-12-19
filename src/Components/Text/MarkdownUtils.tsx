import {useCallback, useMemo} from 'react';
import {type StyleProp, StyleSheet, type TextStyle} from 'react-native';
import type {LinkPressEvent, MarkdownStyle} from 'react-native-enriched-markdown';
import type {VariantProp} from 'react-native-paper/lib/typescript/components/Typography/types';

import {useLinking} from '#src/Context/Contexts/LinkingContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

export {stripMarkdownIdentifier, stripObjectReplacementCharacters} from '#src/Libraries/Markdown/MarkdownPreprocess';

interface MarkdownLinkHandlers {
  mentionOnPress?: (username: string) => void;
  hashtagOnPress?: (tag: string) => void;
}

/**
 * Hook to create the Markdown link handler. Mentions and hashtags (recognized from plain text, see
 * MENTION_OR_HASHTAG_PATTERN) go to their own handlers; server-relative paths such as `/forums` are made
 * absolute against the server; everything else is processed for deep linking by LinkingProvider's
 * `openWebUrl`.
 * https://github.com/jocosocial/tricordarr/issues/252
 */
export const useMarkdownLinkHandler = ({mentionOnPress, hashtagOnPress}: MarkdownLinkHandlers = {}) => {
  const {openWebUrl} = useLinking();
  const {serverUrl} = useSwiftarrQueryClient();

  return useCallback(
    ({url}: LinkPressEvent) => {
      if (url.startsWith('@')) {
        mentionOnPress?.(url);
        return;
      }
      if (url.startsWith('#')) {
        hashtagOnPress?.(url);
        return;
      }
      if (url.startsWith('/')) {
        openWebUrl(serverUrl.replace(/\/+$/, '') + url);
        return;
      }
      openWebUrl(url);
    },
    [hashtagOnPress, mentionOnPress, openWebUrl, serverUrl],
  );
};

/**
 * Syntax colors for fenced code on a light surface. The renderer's own defaults are made for a dark one.
 */
const LIGHT_SYNTAX_COLORS = {
  keyword: '#CF222E',
  string: '#0A3069',
  number: '#0550AE',
  constant: '#0550AE',
  comment: '#6E7781',
  function: '#8250DF',
  type: '#953800',
  property: '#0550AE',
  tag: '#116329',
  attribute: '#0550AE',
};

/**
 * Hook to create the Markdown styles from the app theme. The text style and variant a caller gives the
 * text drive the paragraph, so Markdown sits at the same size and color as the plain text around it.
 */
export const useMarkdownStyles = (
  textStyle?: StyleProp<TextStyle>,
  textVariant?: VariantProp<never>,
): MarkdownStyle => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {toRendered} = useTextScale();

  return useMemo(() => {
    const flat = StyleSheet.flatten(textStyle) ?? {};
    const variantFont = textVariant ? theme.fonts[textVariant] : undefined;
    const fontSize =
      flat.fontSize ?? (variantFont && 'fontSize' in variantFont ? variantFont.fontSize : styleDefaults.fontSize);
    const color = typeof flat.color === 'string' ? flat.color : theme.colors.onBackground;
    const heading = (variant: 'headlineMedium' | 'titleLarge' | 'titleMedium' | 'titleSmall' | 'bodyLarge') => ({
      fontSize: theme.fonts[variant].fontSize,
      color,
    });
    const codeSurface = theme.colors.surfaceVariant;

    return {
      paragraph: {fontSize, color, ...(flat.lineHeight ? {lineHeight: flat.lineHeight} : {})},
      h1: heading('headlineMedium'),
      h2: heading('titleLarge'),
      h3: heading('titleMedium'),
      h4: heading('titleSmall'),
      h5: heading('bodyLarge'),
      h6: heading('bodyLarge'),
      link: {color: theme.colors.primary, underline: true},
      code: {
        fontFamily: commonStyles.monospace.fontFamily,
        color: theme.colors.onSurfaceVariant,
        backgroundColor: codeSurface,
        borderColor: codeSurface,
      },
      codeBlock: {
        fontFamily: commonStyles.monospace.fontFamily,
        color: theme.colors.onSurfaceVariant,
        backgroundColor: codeSurface,
        borderColor: theme.colors.outline,
        borderRadius: 4,
        ...(theme.dark ? {} : {syntaxColors: LIGHT_SYNTAX_COLORS}),
      },
      blockquote: {
        color,
        borderColor: theme.colors.outline,
        backgroundColor: codeSurface,
      },
      list: {color, bulletColor: color, markerColor: color},
      table: {
        borderColor: theme.colors.outline,
        headerBackgroundColor: codeSurface,
        headerTextColor: theme.colors.onSurfaceVariant,
      },
      thematicBreak: {color: theme.colors.outline},
      taskList: {
        checkedColor: theme.colors.primary,
        borderColor: theme.colors.outline,
        checkmarkColor: theme.colors.onPrimary,
      },
      // Custom emoji are inline images, so this is the size they draw at.
      inlineImage: {size: Math.round(toRendered(fontSize) * 1.3)},
      highlight: {backgroundColor: theme.colors.twitarrYellow, color: theme.colors.onTwitarrYellow},
    };
  }, [
    commonStyles.monospace.fontFamily,
    styleDefaults.fontSize,
    toRendered,
    textStyle,
    textVariant,
    theme.colors.onBackground,
    theme.colors.onPrimary,
    theme.colors.onSurfaceVariant,
    theme.colors.onTwitarrYellow,
    theme.colors.outline,
    theme.colors.primary,
    theme.colors.surfaceVariant,
    theme.colors.twitarrYellow,
    theme.dark,
    theme.fonts,
  ]);
};
