import React from 'react';
import {Menu} from 'react-native-paper';

import {getStateLoadingIcon} from '#src/Components/Icons/StateLoadingIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useEventPhotographerMutation} from '#src/Queries/Events/EventPhotographerMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import type {EventData} from '#src/Structs/ControllerStructs';

interface PhotographingMenuItemProps {
  event: EventData;
  closeMenu?: () => void;
}

export const PhotographingMenuItem = (props: PhotographingMenuItemProps) => {
  const {commonStyles} = useStyles();
  const photographerMutation = useEventPhotographerMutation();
  // Our own header, so the optimistic update can put us in the event's photographers list.
  const {data: profileData} = useUserProfileQuery();

  const {event} = props;
  const shutternautData = event.shutternautData;

  const handlePhotographerToggle = () => {
    if (!shutternautData) {
      return;
    }
    const newValue = !shutternautData.userIsPhotographer;
    // The mutation hook applies the optimistic update and rolls it back on error.
    photographerMutation.mutate(
      {
        event,
        selfHeader: profileData?.header,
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
      title={'Photographing'}
      style={shutternautData.userIsPhotographer ? commonStyles.surfaceVariant : undefined}
      leadingIcon={getStateLoadingIcon({
        isLoading: photographerMutation.isPending,
        state: shutternautData.userIsPhotographer,
        iconTrue: AppIcons.check,
        iconFalse: AppIcons.shutternaut,
      })}
      onPress={handlePhotographerToggle}
      disabled={photographerMutation.isPending}
    />
  );
};
