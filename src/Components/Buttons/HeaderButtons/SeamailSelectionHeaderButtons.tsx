import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {BulkActionHandler} from '#src/Hooks/List/useDeselectOnAction';
import {useFezMarkReadMutation} from '#src/Queries/Fez/FezMutations';
import {useFezMuteMutation} from '#src/Queries/Fez/FezMuteMutations';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {Selectable} from '#src/Types/Selectable';

interface SeamailSelectionHeaderButtonsProps {
  items?: FezData[];
  selectedItems: Selectable[];
  onActionComplete: BulkActionHandler;
}

export const SeamailSelectionHeaderButtons = (props: SeamailSelectionHeaderButtonsProps) => {
  const {commonStyles} = useStyles();
  const muteMutation = useFezMuteMutation();
  const markReadMutation = useFezMarkReadMutation();
  // Disables the buttons while the batch is in flight so a fast repeat tap cannot re-fire it and flip a relation
  // back off before the first pass lands. See #533. Never drive the list's pull-to-refresh spinner from here: on iOS,
  // turning it on scrolls the list to the top.
  const [busy, setBusy] = useState(false);

  const markAsRead = async () => {
    setBusy(true);
    // The mutation hook applies the cache update; the server marks the chat read without a GET.
    const mutations = props.selectedItems.map(selectedItem =>
      markReadMutation.mutateAsync({fezID: selectedItem.id, isBulk: true}),
    );
    const results = await Promise.allSettled(mutations);
    setBusy(false);
    props.onActionComplete(props.selectedItems, results);
  };

  const handleMute = async () => {
    setBusy(true);
    const mutations = props.selectedItems.map(selectedItem => {
      const sourceItem = props.items?.find(item => item.fezID === selectedItem.id);
      if (!sourceItem?.members) return Promise.resolve();
      const action = sourceItem.members.isMuted ? 'unmute' : 'mute';
      return muteMutation.mutateAsync({action, fezID: sourceItem.fezID, isBulk: true});
    });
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
        testID={'seamailSelectionMarkRead-headerButton'}
      />
      <Item
        iconName={AppIcons.mute}
        title={'Mute'}
        onPress={handleMute}
        disabled={disableButtons}
        style={disableButtons ? commonStyles.disabled : undefined}
        testID={'seamailSelectionMute-headerButton'}
      />
    </MaterialHeaderButtons>
  );
};
