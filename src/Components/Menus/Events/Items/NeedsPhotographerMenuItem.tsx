import React from 'react';
import {Menu} from 'react-native-paper';

import {getStateLoadingIcon} from '#src/Components/Icons/StateLoadingIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useEventNeedsPhotographerMutation} from '#src/Queries/Events/EventPhotographerMutations';
import type {EventData} from '#src/Structs/ControllerStructs';

interface NeedsPhotographerMenuItemProps {
  event: EventData;
  closeMenu?: () => void;
}

export const NeedsPhotographerMenuItem = (props: NeedsPhotographerMenuItemProps) => {
  const {commonStyles} = useStyles();
  const needsPhotographerMutation = useEventNeedsPhotographerMutation();

  const {event} = props;
  const shutternautData = event.shutternautData;

  const handleNeedsPhotographerToggle = () => {
    if (!shutternautData) {
      return;
    }
    const newValue = !shutternautData.needsPhotographer;
    // The mutation hook applies the optimistic update and rolls it back on error.
    needsPhotographerMutation.mutate(
      {
        event,
        action: newValue ? 'create' : 'delete',
      },
      {
        onSettled: () => {
          props.closeMenu?.();
        },
      },
    );
  };

  if (!shutternautData) {
    return null;
  }

  return (
    <Menu.Item
      title={'Needs Photographer'}
      style={shutternautData.needsPhotographer ? commonStyles.surfaceVariant : undefined}
      leadingIcon={getStateLoadingIcon({
        isLoading: needsPhotographerMutation.isPending,
        state: shutternautData.needsPhotographer,
        iconTrue: AppIcons.check,
        iconFalse: AppIcons.needsPhotographer,
      })}
      onPress={handleNeedsPhotographerToggle}
      disabled={needsPhotographerMutation.isPending}
    />
  );
};
