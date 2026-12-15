import React, {type FC, useMemo, useRef} from 'react';
import {Pressable, ScrollView, type ScrollViewInstance, StyleSheet, View} from 'react-native';
import type {SuggestionsProvidedProps} from 'react-native-controlled-mentions';
import {Text} from 'react-native-paper';

import {ReactionIcon} from '#src/Components/Reactions/ReactionIcon';
import {getMentionSuggestionsMaxHeight} from '#src/Components/Views/Content/ContentPostMentionSuggestionsView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useEmojiShortcodeSuggestions} from '#src/Hooks/UI/useEmojiShortcodeSuggestions';

/** PascalCase stem for a testID: `thumbsup` becomes `Thumbsup`, `slightly_smiling` becomes `SlightlySmiling`. */
const toTestIDStem = (shortcode: string): string =>
  shortcode
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

interface ContentPostEmojiSuggestionsProps {
  /** The list sits below its input rather than above, so the best matches are listed first. */
  below?: boolean;
}

/**
 * Suggestion list shown while typing a `:shortcode` in a content post. Each row shows the emoji beside
 * its shortcode; choosing one hands its text (a Unicode character or a custom `:name:` token) to
 * onSelect. Rendered above the input the best match is last, so it sits nearest the input.
 */
export const ContentPostEmojiSuggestionsView: FC<SuggestionsProvidedProps & ContentPostEmojiSuggestionsProps> = ({
  keyword,
  onSelect,
  below = false,
}) => {
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const suggestions = useEmojiShortcodeSuggestions(keyword);
  const {commonStyles} = useStyles();
  const maxHeight = getMentionSuggestionsMaxHeight();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {maxHeight, ...commonStyles.background},
        pressable: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          padding: 12,
        },
        name: {...commonStyles.marginLeftSmall, ...commonStyles.flex},
      }),
    [commonStyles, maxHeight],
  );

  const ordered = useMemo(() => (below ? suggestions : [...suggestions].reverse()), [below, suggestions]);

  if (ordered.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        // A suggestion must be tappable while the keyboard is up, as in ContentPostForm.
        keyboardShouldPersistTaps={'always'}
        nestedScrollEnabled={true}
        bounces={false}
        ref={scrollViewRef}
        // Keep the end nearest the input in view as results change when the list is above it.
        onContentSizeChange={() => !below && scrollViewRef.current?.scrollToEnd({animated: false})}
        scrollsToTop={false}>
        {ordered.map(one => (
          <Pressable
            key={one.key}
            testID={`contentPostEmojiSuggestion${toTestIDStem(one.shortcode)}-button`}
            onPress={() => onSelect({id: one.insertText, name: one.shortcode})}
            style={styles.pressable}>
            <ReactionIcon reaction={one.insertText} size={24} />
            <Text style={styles.name}>:{one.shortcode}:</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};
