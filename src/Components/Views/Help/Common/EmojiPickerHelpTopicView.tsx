import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {Emoji} from '#src/Components/Icons/Emoji';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

/** Help topic listing the server's custom emoji and the token that inserts each one. */
export const EmojiPickerHelpTopicView = () => {
  const {commonStyles} = useStyles();
  const {customEmoji} = useEmojiCatalog();

  const styles = StyleSheet.create({
    emojiContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'flex-start',
    },
    emojiRow: {
      ...commonStyles.flexRow,
      ...commonStyles.marginBottomSmall,
      ...commonStyles.alignItemsCenter,
      width: '48%',
      marginHorizontal: '1%',
    },
    emojiIconContainer: {
      ...commonStyles.marginRightSmall,
    },
    emojiNameText: {
      ...commonStyles.fontSizeNative,
      ...commonStyles.onBackground,
    },
  });

  return (
    <>
      <HelpTopicView title={'Custom Emoji'}>Insert custom emoji into your post.</HelpTopicView>
      <PaddedContentView>
        <View style={styles.emojiContainer}>
          {customEmoji.map(emoji => (
            <View key={emoji.reaction} style={styles.emojiRow}>
              <View style={styles.emojiIconContainer}>
                <Emoji emoji={emoji} />
              </View>
              <Text selectable={true} style={styles.emojiNameText}>
                {emoji.reaction}
              </Text>
            </View>
          ))}
        </View>
      </PaddedContentView>
    </>
  );
};
