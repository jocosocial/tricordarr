import React from 'react';
import {Menu} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface ManagePerformersMenuItemProps {
  eventID: string;
}

/**
 * Opens the performer management screen for an event. Navigation item, so no closeMenu; menus close
 * on navigation. Must render inside a MenuContextBridge.
 */
export const ManagePerformersMenuItem = ({eventID}: ManagePerformersMenuItemProps) => {
  const openPath = useOpenPath();
  return (
    <Menu.Item
      title={'Manage Performers'}
      leadingIcon={AppIcons.twitarrteam}
      onPress={() => openPath(AppPaths.eventPerformersManage(eventID))}
    />
  );
};
