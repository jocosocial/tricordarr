import {forwardRef, useMemo} from 'react';
import {StyleSheet, type TextStyle, type View} from 'react-native';
import {List} from 'react-native-paper';
import type {Props as RNPListItemProps} from 'react-native-paper/lib/typescript/components/List/ListItem';

import {useTextScale} from '#src/Context/Contexts/TextScaleContext';

/** Paper hardcodes List.Item's title at 16 and its description at 14, ignoring the theme's fonts. */
const TITLE_SIZE = 16;
const DESCRIPTION_SIZE = 14;

/** From this text scale up, titles and descriptions wrap rather than truncate. */
const WRAP_TEXT_SCALE = 1.3;

/**
 * Paper's List.Item with its hardcoded title and description sizes replaced by text-scaled ones, and unlimited lines
 * at large text sizes. Props the caller passes win. Use this instead of `List.Item` directly.
 */
export const BaseListItem = forwardRef<View, RNPListItemProps>((props, ref) => {
  const {scale, toToken} = useTextScale();
  const wraps = scale >= WRAP_TEXT_SCALE;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {fontSize: toToken(TITLE_SIZE), ...(StyleSheet.flatten(props.titleStyle) as TextStyle | undefined)},
        description: {
          fontSize: toToken(DESCRIPTION_SIZE),
          ...(StyleSheet.flatten(props.descriptionStyle) as TextStyle | undefined),
        },
      }),
    [props.descriptionStyle, props.titleStyle, toToken],
  );

  return (
    <List.Item
      ref={ref}
      titleNumberOfLines={wraps ? 0 : undefined}
      descriptionNumberOfLines={wraps ? 0 : undefined}
      {...props}
      titleStyle={styles.title}
      descriptionStyle={styles.description}
    />
  );
});
