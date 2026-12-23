import type {AxiosResponse} from 'axios';
import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import type {SetRefreshing} from '#src/Hooks/List/useRefresh';
import {useForumMarkReadMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import type {ForumListData} from '#src/Structs/ControllerStructs';
import type {Selectable} from '#src/Types/Selectable';

interface ForumSelectionHeaderButtonsProps {
  setRefreshing: SetRefreshing;
  categoryID?: string;
  items?: ForumListData[];
  selectedItems: Selectable[];
}

export const ForumSelectionHeaderButtons = (props: ForumSelectionHeaderButtonsProps) => {
  const relationMutation = useForumRelationMutation();
  const {commonStyles} = useStyles();
  const markReadMutation = useForumMarkReadMutation();
  const {invalidateForum} = useForumCacheReducer();
  // Tracks the batch mutation separately from props.setRefreshing: that drives the pull-to-refresh
  // spinner on the parent list, not this button's own tappability. Without it a fast repeat tap
  // re-fires the whole batch and can flip a relation back off before the first pass lands. See #533.
  const [busy, setBusy] = useState(false);

  const onPress = async (relation: 'mute' | 'favorite') => {
    setBusy(true);
    props.setRefreshing(true);

    // https://stackoverflow.com/questions/70771324/how-to-handle-multiple-mutations-in-parallel-with-react-query
    // Bulk operation: the mutation hook applies each item optimistically and rolls back its own
    // failures; one invalidate once the whole batch has settled reconciles the rest (see
    // "Optimistic Cache Updates" in docs/conventions/data/cache-and-state.md).
    const mutations: Promise<AxiosResponse<void, any>>[] = [];
    props.selectedItems.forEach(selectedItem => {
      const sourceItem = props.items?.find(item => item.forumID === selectedItem.id);
      if (!sourceItem) return;
      const relationStatus = relation === 'favorite' ? sourceItem.isFavorite : sourceItem.isMuted;
      const newValue = !relationStatus;
      const mutation = relationMutation.mutateAsync({
        forumID: sourceItem.forumID,
        categoryID: props.categoryID,
        relationType: relation,
        action: newValue ? 'create' : 'delete',
      });
      mutations.push(mutation);
    });
    await Promise.allSettled(mutations);
    await invalidateForum(undefined, props.categoryID);
    props.setRefreshing(false);
    setBusy(false);
  };

  const markAsRead = async () => {
    setBusy(true);
    props.setRefreshing(true);
    const mutations: Promise<AxiosResponse<void, any>>[] = [];

    props.selectedItems.forEach(selectedItem => {
      const sourceItem = props.items?.find(item => item.forumID === selectedItem.id);
      if (!sourceItem) return;
      mutations.push(markReadMutation.mutateAsync({forumID: sourceItem.forumID, categoryID: props.categoryID}));
    });
    // The mutation hook marks each thread read in the cache as it starts.
    await Promise.allSettled(mutations);
    props.setRefreshing(false);
    setBusy(false);
  };

  const disableButtons = props.selectedItems.length === 0 || busy;

  return (
    <MaterialHeaderButtons>
      <Item
        iconName={AppIcons.markAsRead}
        title={'Mark as Read'}
        onPress={markAsRead}
        disabled={disableButtons}
        style={disableButtons ? commonStyles.disabled : undefined}
        testID={'forumSelectionMarkRead-headerButton'}
      />
      <Item
        iconName={AppIcons.favorite}
        title={'Favorite'}
        onPress={() => onPress('favorite')}
        disabled={disableButtons}
        style={disableButtons ? commonStyles.disabled : undefined}
        testID={'forumSelectionFavorite-headerButton'}
      />
      <Item
        iconName={AppIcons.mute}
        title={'Mute'}
        onPress={() => onPress('mute')}
        disabled={disableButtons}
        style={disableButtons ? commonStyles.disabled : undefined}
        testID={'forumSelectionMute-headerButton'}
      />
    </MaterialHeaderButtons>
  );
};
