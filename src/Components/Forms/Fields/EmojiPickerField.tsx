import {useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton} from 'react-native-paper';

import {Emoji} from '#src/Components/Icons/Emoji';
import {type CustomEmoji, useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {PostContentData} from '#src/Structs/ControllerStructs';

/** Row of the server's custom emoji under a composer; a tap appends the emoji's token to the text. */
export const EmojiPickerField = () => {
  const {commonStyles} = useStyles();
  const {customEmoji} = useEmojiCatalog();
  const {values, setFieldValue} = useFormikContext<PostContentData>();

  const styles = StyleSheet.create({
    outerView: {
      ...commonStyles.flexRow,
      ...commonStyles.flexWrap,
      ...commonStyles.justifyCenter,
    },
  });

  const handleEmojiPress = (emoji: string) => {
    void setFieldValue('text', `${values.text}${emoji}`);
  };

  const getEmojiIcon = (emoji: CustomEmoji) => <Emoji emoji={emoji} size={30} />;

  return (
    <View style={styles.outerView}>
      {customEmoji.map(emoji => (
        <IconButton
          testID={`contentPostEmoji${emoji.reaction}-button`}
          key={emoji.reaction}
          onPress={() => handleEmojiPress(emoji.reaction)}
          icon={() => getEmojiIcon(emoji)}
        />
      ))}
    </View>
  );
};
