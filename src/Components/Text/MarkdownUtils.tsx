import {
  type ASTNode,
  type MarkdownStyleMap,
  type OnLinkPress,
  openUrl,
  type RenderRules,
} from '@ronradtke/react-native-markdown-display';
import {useCallback, useMemo} from 'react';
import {Text as RNText, type StyleProp, StyleSheet, type TextStyle} from 'react-native';
import {Text} from 'react-native-paper';
import type {VariantProp} from 'react-native-paper/lib/typescript/components/Typography/types';

import {useLinking} from '#src/Context/Contexts/LinkingContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

/**
 * Hook to create markdown link handler that processes URLs for deep linking.
 * Delegates to LinkingProvider (useTwitarr().openWebUrl) for URL processing.
 * https://github.com/jocosocial/tricordarr/issues/252
 */
export const useMarkdownLinkHandler = () => {
  const {openWebUrl} = useLinking();

  return useCallback(
    (url: string) => {
      openWebUrl(url);
      // Return false to prevent default handling by the markdown library
      return false;
    },
    [openWebUrl],
  );
};

/**
 * Hook to create markdown styles.
 */
export const useMarkdownStyles = (textStyle?: StyleProp<TextStyle>) => {
  const {commonStyles, styleDefaults} = useStyles();

  return useMemo(
    (): MarkdownStyleMap =>
      StyleSheet.create({
        text: {
          ...commonStyles.onBackground,
          ...(textStyle as TextStyle),
        },
        body: {
          ...commonStyles.onBackground,
          fontSize: styleDefaults.fontSize,
        },
        code_inline: {
          ...commonStyles.background,
          ...commonStyles.onBackground,
        },
        code_block: {
          ...commonStyles.background,
          ...commonStyles.onBackground,
        },
        fence: {
          ...commonStyles.background,
          ...commonStyles.onBackground,
        },
        bullet_list_icon: {
          ...commonStyles.onBackground,
        },
        ordered_list_icon: {
          ...commonStyles.onBackground,
        },
        // The library's default link style sets marginBottom: -4 to compensate for
        // wrapping links in a Pressable (see createLinkRule below for why that's no
        // longer needed here). Reset it so it doesn't shift the link text.
        link: {
          marginBottom: 0,
        },
      }) as MarkdownStyleMap,
    [commonStyles.onBackground, commonStyles.background, textStyle, styleDefaults.fontSize],
  );
};

/**
 * Determines the text variant based on heading level in parent nodes.
 */
export const getHeadingVariant = (
  parentNodes: ASTNode[] | undefined,
  defaultVariant?: VariantProp<never>,
): VariantProp<never> | undefined => {
  let variant: VariantProp<never> | undefined = defaultVariant;

  if (parentNodes && parentNodes.length > 0) {
    // Find the closest heading parent node
    const headingParent = parentNodes.find((parent: ASTNode) => {
      const type = parent.type;
      return type && (type.startsWith('heading') || type.startsWith('h') || type === 'heading');
    });

    if (headingParent) {
      let level: number | undefined;
      // Try to extract level from type (e.g., "heading1" -> 1, "h2" -> 2)
      const headingMatch = headingParent.type.match(/(?:heading|h)(\d+)/);
      if (headingMatch) {
        level = parseInt(headingMatch[1], 10);
      } else if ((headingParent as any).depth) {
        // Some markdown parsers use a depth property
        level = (headingParent as any).depth;
      }

      if (level) {
        // Map heading levels to appropriate variants
        switch (level) {
          case 1:
            variant = 'headlineMedium';
            break;
          case 2:
            variant = 'titleLarge';
            break;
          case 3:
            variant = 'titleMedium';
            break;
          case 4:
            variant = 'titleSmall';
            break;
          default:
            variant = 'bodyLarge';
        }
      }
    }
  }

  return variant;
};

/**
 * Creates a textgroup render rule for markdown.
 */
export const createTextgroupRule = (
  textVariant?: VariantProp<never>,
  selectable: boolean = true,
): RenderRules['textgroup'] => {
  return (node: ASTNode, children, parentNodes, styles) => {
    const variant = getHeadingVariant(parentNodes, textVariant);

    return (
      <Text key={node.key} variant={variant} style={styles.text} selectable={selectable}>
        {children}
      </Text>
    );
  };
};

/**
 * Creates a link render rule for markdown.
 *
 * The library's default "link" rule wraps the link in a Pressable (a View). Since a
 * View nested inside the paragraph's Text is treated as an inline attachment and
 * positioned via a different (baseline-anchoring) mechanism than normal nested Text
 * runs, this caused the underlined link text to render a few pixels off from the
 * rest of the line. Rendering the link as a plain nested <Text onPress={...}>
 * instead avoids the View-in-Text nesting entirely, since Text supports onPress
 * natively, keeping it aligned with its sibling text nodes.
 */
export const createLinkRule = (): RenderRules['link'] => {
  return (node, children, _parent, styles, onLinkPress) => {
    const linkPressHandler = typeof onLinkPress === 'function' ? (onLinkPress as OnLinkPress) : undefined;
    return (
      <RNText
        key={node.key}
        style={styles.link as StyleProp<TextStyle>}
        accessibilityRole={'link'}
        onPress={() => openUrl(node.attributes.href, linkPressHandler)}>
        {children}
      </RNText>
    );
  };
};

/**
 * Strips the markdown identifier from text.
 */
export const stripMarkdownIdentifier = (text: string): string => {
  const markdownIdentifier = '<Markdown>';
  return text.replace(markdownIdentifier, '').trim();
};

/**
 * Strips Unicode Object Replacement Characters (U+FFFC). Some clients (e.g. iOS, via
 * Genmoji or other inline attachments) leave this placeholder behind in submitted text
 * after the actual embedded content is discarded, which otherwise renders as a broken
 * "tofu" box. https://github.com/jocosocial/tricordarr/issues/545
 */
export const stripObjectReplacementCharacters = (text: string): string => {
  return text.replace(/￼/g, '');
};
