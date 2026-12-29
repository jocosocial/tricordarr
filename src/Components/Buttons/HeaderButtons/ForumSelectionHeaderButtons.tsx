import type {AxiosResponse} from 'axios';
import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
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
  // Disables the buttons while the batch is in flight so a fast repeat tap cannot re-fire it and flip a relation
  // back off before the first pass lands. See #533. Never drive the list's pull-to-refresh spinner from here: on iOS,
  // turning it on scrolls the list to the top.
  const [busy, setBusy] = useState(false);

  const onPress = async (relation: 'mute' | 'favorite') => {
    setBusy(true);

    // https://stackoverflow.com/questions/70771324/how-to-handle-multiple-mutations-in-parallel-with-react-query
    // The mutation hook updates the cache as each write starts, and undoes its own failures. Don't refetch after the
    // batch: the server sorts muted threads to the end of a category, so the rows would leave the list the user is
    // reading. See "When a list moves" in docs/conventions/interface/lists.md.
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
        isBulk: true,
      });
      mutations.push(mutation);
    });
    const results = await Promise.allSettled(mutations);
    setBusy(false);
    props.onActionComplete(props.selectedItems, results);
  };

  const markAsRead = async () => {
    setBusy(true);
    const mutations: Promise<AxiosResponse<void, any>>[] = [];

    props.selectedItems.forEach(selectedItem => {
      const sourceItem = props.items?.find(item => item.forumID === selectedItem.id);
      if (!sourceItem) return;
      mutations.push(
        markReadMutation.mutateAsync({forumID: sourceItem.forumID, categoryID: props.categoryID, isBulk: true}),
      );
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
