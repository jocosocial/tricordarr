import type {AxiosResponse} from 'axios';
import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useForumCacheReducer} from '#src/Hooks/Forum/useForumCacheReducer';
import type {BulkActionHandler} from '#src/Hooks/List/useDeselectOnAction';
import {useForumMarkReadMutation} from '#src/Queries/Forum/ForumThreadMutationQueries';
import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import type {ForumListData} from '#src/Structs/ControllerStructs';
import type {Selectable} from '#src/Types/Selectable';

interface ForumSelectionHeaderButtonsProps {
  categoryID?: string;
  items?: ForumListData[];
  selectedItems: Selectable[];
  onActionComplete: BulkActionHandler;
}

export const ForumSelectionHeaderButtons = (props: ForumSelectionHeaderButtonsProps) => {
  const relationMutation = useForumRelationMutation();
  const {commonStyles} = useStyles();
  const markReadMutation = useForumMarkReadMutation();
  const {invalidateForum} = useForumCacheReducer();
  // Disables the buttons while the batch is in flight so a fast repeat tap cannot re-fire it and flip a relation
  // back off before the first pass lands. See #533. Never drive the list's pull-to-refresh spinner from here: on iOS,
  // turning it on scrolls the list to the top.
  const [busy, setBusy] = useState(false);

  const onPress = async (relation: 'mute' | 'favorite') => {
    setBusy(true);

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
    const results = await Promise.allSettled(mutations);
    // Before the refetch, which can take a while and has no bearing on whether the writes worked.
    props.onActionComplete(props.selectedItems, results);
    await invalidateForum(undefined, props.categoryID);
    setBusy(false);
  };

  const markAsRead = async () => {
    setBusy(true);
    const mutations: Promise<AxiosResponse<void, any>>[] = [];

    props.selectedItems.forEach(selectedItem => {
      const sourceItem = props.items?.find(item => item.forumID === selectedItem.id);
      if (!sourceItem) return;
      mutations.push(markReadMutation.mutateAsync({forumID: sourceItem.forumID, categoryID: props.categoryID}));
    });
    // The mutation hook marks each thread read in the cache as it starts.
    const results = await Promise.allSettled(mutations);
    setBusy(false);
    props.onActionComplete(props.selectedItems, results);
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
