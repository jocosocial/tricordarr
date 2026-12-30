import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {ComposerDraftListItemSwipeable} from '#src/Components/Swipeables/ComposerDraftListItemSwipeable';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {type ComposerDraft, getComposerDraftID} from '#src/Libraries/Storage/ComposerDraftStorage';
import {getMentionPlainText} from '#src/Libraries/Users/MentionCandidates';

interface DraftListItemProps {
  draft: ComposerDraft;
  onPress: () => void;
  /** Discards the draft. Called after the user confirms. */
  onDiscard: () => void;
}

/**
 * The kind of conversation a draft belongs to, as the user knows it.
 */
const getDraftKindLabel = (draft: ComposerDraft) =>
  draft.target.kind === 'forum' ? 'Forum' : FezTypeHelpers.getLabel(draft.target.fezType);

/**
 * One saved draft: the thread or chat it belongs to, a snippet of what was typed, and when it was last saved.
 * Tapping it opens the thread or chat; swiping it gives Discard.
 */
export const DraftListItem = ({draft, onPress, onDiscard}: DraftListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: theme.colors.background,
          ...commonStyles.paddingRightSmall,
        },
        title: commonStyles.bold,
      }),
    [commonStyles, theme.colors.background],
  );

  const photoCount = draft.images.length;
  const snippet = getMentionPlainText(draft.text).trim() || `${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`;

  const getDescription = () => (
    <View>
      <Text variant={'bodyMedium'}>{getDraftKindLabel(draft)}</Text>
      <Text variant={'bodyMedium'} numberOfLines={2}>
        {snippet}
      </Text>
      <Text variant={'bodyMedium'}>
        Saved <RelativeTimeTag date={new Date(draft.updatedAt)} variant={'bodyMedium'} />
      </Text>
    </View>
  );

  const draftID = getComposerDraftID(draft.target);

  return (
    <ComposerDraftListItemSwipeable key={draftID} title={draft.target.title} onDiscard={onDiscard}>
      <ListItem
        testID={`draft-${draft.target.kind}-${draft.target.kind === 'forum' ? draft.target.forumID : draft.target.fezID}`}
        style={styles.item}
        title={draft.target.title}
        titleStyle={styles.title}
        titleNumberOfLines={1}
        description={getDescription}
        onPress={onPress}
      />
    </ComposerDraftListItemSwipeable>
  );
};
