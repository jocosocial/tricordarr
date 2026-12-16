import React, {memo, useMemo} from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {Emoji} from '#src/Components/Icons/Emoji';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';

interface ReactionIconProps {
  reaction: string;
  size?: number;
}

/**
 * Draws a reaction, a Unicode emoji or one of the server's custom emoji, in a fixed square. Both
 * kinds take exactly the same space, so a row of mixed reactions lines up.
 */
const ReactionIconInternal = ({reaction, size = 18}: ReactionIconProps) => {
  const {getCustomEmoji} = useEmojiCatalog();
  const customEmoji = getCustomEmoji(reaction);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        box: {
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        },
        unicode: {
          // Emoji glyphs fill more of the line than letters; this keeps one inside the box.
          fontSize: Math.round(size * 0.8),
          lineHeight: size,
          textAlign: 'center',
          includeFontPadding: false,
        },
      }),
    [size],
  );

  return (
    <View style={styles.box}>
      {customEmoji ? (
        <Emoji emoji={customEmoji} size={size} />
      ) : (
        <Text style={styles.unicode} allowFontScaling={false}>
          {reaction}
        </Text>
      )}
    </View>
  );
};

export const ReactionIcon = memo(ReactionIconInternal);
