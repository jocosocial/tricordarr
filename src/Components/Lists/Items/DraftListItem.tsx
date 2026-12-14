import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';

interface DraftListItemProps {
  draft: ComposerDraft;
  onPress: () => void;
}

/**
 * The kind of conversation a draft belongs to, as the user knows it.
 */
const getDraftKindLabel = (draft: ComposerDraft) =>
  draft.target.kind === 'forum' ? 'Forum' : FezTypeHelpers.getLabel(draft.target.fezType);

/**
 * One saved draft: the thread or chat it belongs to, a snippet of what was typed, and when it was last saved.
 */
export const DraftListItem = ({draft, onPress}: DraftListItemProps) => {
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
  const snippet = draft.text.trim() || `${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}`;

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

  return (
    <ListItem
      testID={`draft-${draft.target.kind}-${draft.target.kind === 'forum' ? draft.target.forumID : draft.target.fezID}`}
      style={styles.item}
      title={draft.target.title}
      titleStyle={styles.title}
      titleNumberOfLines={1}
      description={getDescription}
      onPress={onPress}
    />
  );
};
