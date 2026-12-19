import * as React from 'react';
import {Menu} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {getModerateResourcePath, type ModerateResource} from '#src/Libraries/ModerationNavigation';

interface ModerateMenuItemProps {
  closeMenu: () => void;
  resource: ModerateResource;
  resourceID: string;
}

/**
 * Overflow-menu item that opens the native moderation screen for a piece of content.
 */
export const ModerateMenuItem = (props: ModerateMenuItemProps) => {
  const openPath = useOpenPath();
  return (
    <Menu.Item
      dense={false}
      leadingIcon={AppIcons.moderator}
      title={'Moderate'}
      onPress={() => {
        openPath(getModerateResourcePath(props.resource, props.resourceID));
        props.closeMenu();
      }}
    />
  );
};
