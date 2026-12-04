import {useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton} from 'react-native-paper';

import {Emoji} from '#src/Components/Icons/Emoji';
import {useCustomEmoji} from '#src/Context/Contexts/CustomEmojiContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {PostContentData} from '#src/Structs/ControllerStructs';

export const EmojiPickerField = () => {
  const {commonStyles} = useStyles();
  const CustomEmoji = useCustomEmoji();
  const {values, setFieldValue} = useFormikContext<PostContentData>();

  const styles = StyleSheet.create({
    outerView: {
      ...commonStyles.flexRow,
      ...commonStyles.flexWrap,
      ...commonStyles.justifyCenter,
    },
    emoji: {
      width: 30,
      height: 30,
    },
  });

  const handleEmojiPress = (emoji: string) => {
    void setFieldValue('text', `${values.text}${emoji}`);
  };

  const getEmojiIcon = (emoji: string) => <Emoji style={styles.emoji} emojiName={emoji} />;

  return (
    <View style={styles.outerView}>
      {Object.keys(CustomEmoji)
        .filter(emoji => !CustomEmoji[emoji as string].secret)
        .map((emoji, index) => {
          return (
            <IconButton
              testID={`contentPostEmoji${emoji}-button`}
              key={index}
              onPress={() => handleEmojiPress(emoji)}
              icon={() => getEmojiIcon(emoji as string)}
            />
          );
        })}
    </View>
  );
};
