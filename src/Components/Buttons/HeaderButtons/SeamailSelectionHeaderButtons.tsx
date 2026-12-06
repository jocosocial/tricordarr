import React, {useState} from 'react';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {SetRefreshing} from '#src/Hooks/List/useRefresh';
import {useFezMarkReadMutation} from '#src/Queries/Fez/FezMutations';
import {useFezMuteMutation} from '#src/Queries/Fez/FezMuteMutations';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {Selectable} from '#src/Types/Selectable';

interface SeamailSelectionHeaderButtonsProps {
  setRefreshing: SetRefreshing;
  items?: FezData[];
  selectedItems: Selectable[];
}

export const SeamailSelectionHeaderButtons = (props: SeamailSelectionHeaderButtonsProps) => {
  const {commonStyles} = useStyles();
  const muteMutation = useFezMuteMutation();
  const markReadMutation = useFezMarkReadMutation();
  // Tracks the batch mutation separately from props.setRefreshing: that drives the pull-to-refresh
  // spinner on the parent list, not this button's own tappability. Without it a fast repeat tap
  // re-fires the whole batch and can flip a relation back off before the first pass lands. See #533.
  const [busy, setBusy] = useState(false);

  const markAsRead = async () => {
    setBusy(true);
    props.setRefreshing(true);
    // The mutation hook applies the cache update; the server marks the chat read without a GET.
    const mutations = props.selectedItems.map(selectedItem => markReadMutation.mutateAsync({fezID: selectedItem.id}));
    await Promise.allSettled(mutations);
    props.setRefreshing(false);
    setBusy(false);
  };

  const handleMute = async () => {
    setBusy(true);
    props.setRefreshing(true);
    const mutations = props.selectedItems.map(selectedItem => {
      const sourceItem = props.items?.find(item => item.fezID === selectedItem.id);
      if (!sourceItem?.members) return Promise.resolve();
      const action = sourceItem.members.isMuted ? 'unmute' : 'mute';
      return muteMutation.mutateAsync({action, fezID: sourceItem.fezID});
    });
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
