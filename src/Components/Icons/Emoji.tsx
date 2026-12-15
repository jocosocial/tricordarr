import FastImage, {type ImageStyle as FastImageStyle} from '@d11/react-native-fast-image';
import React, {memo, useMemo} from 'react';
import {StyleSheet} from 'react-native';

import type {CustomEmoji} from '#src/Context/Contexts/EmojiCatalogContext';
import {getInlineEmojiStyle} from '#src/Styles/InlineEmojiStyle';

interface EmojiProps {
  emoji: CustomEmoji;
  /** Width and height of a standalone emoji, such as in a picker or a reaction badge. */
  size?: number;
  /**
   * For an emoji inside a line of text: that text's font size as displayed, system font scaling
   * included. The emoji then takes its size and vertical position from the text, and `size` is
   * ignored. See getInlineEmojiStyle.
   */
  textFontSize?: number;
}

/**
 * Draws one of the server's custom emoji. This is not APIImage: emoji are small static site images,
 * not Swiftarr image-store files with thumbnails and a lightbox, and they appear inline many times per
 * thread. It follows APIImage in drawing from FastImage's disk cache, which EmojiCatalogProvider
 * resolves once per emoji rather than once per drawing. The emoji's name is its accessibility label.
 */
const EmojiInternal = ({emoji, size = 20, textFontSize}: EmojiProps) => {
  const styles = useMemo(
    () =>
      StyleSheet.create({
        image: textFontSize !== undefined ? getInlineEmojiStyle(textFontSize) : {width: size, height: size},
      }),
    [size, textFontSize],
  );
  const source = useMemo(() => ({uri: emoji.uri}), [emoji.uri]);
  return (
    <FastImage
      source={source}
      style={styles.image as FastImageStyle}
      resizeMode={FastImage.resizeMode.contain}
      accessible={true}
      accessibilityRole={'image'}
      accessibilityLabel={emoji.name}
    />
  );
};

export const Emoji = memo(EmojiInternal);
