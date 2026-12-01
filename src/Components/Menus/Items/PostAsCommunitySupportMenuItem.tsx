import * as React from 'react';
import {Menu} from 'react-native-paper';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';

interface PostAsCommunitySupportMenuItemProps {
  closeMenu: () => void;
}

/**
 * Toggles the screen's CommunitySupport elevation. Reads ElevationContext directly, so it must render
 * inside a MenuContextBridge (AppMenu provides one).
 */
export const PostAsCommunitySupportMenuItem = ({closeMenu}: PostAsCommunitySupportMenuItemProps) => {
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const {asCommunitySupport, toggleCommunitySupport} = useElevation();
  const {commonStyles} = useStyles();

  if (!canAccessCommunitySupport) {
    return null;
  }
  return (
    <Menu.Item
      title={'Post as CommunitySupport'}
      dense={false}
      leadingIcon={AppIcons.communitySupport}
      onPress={() => {
        toggleCommunitySupport();
        closeMenu();
      }}
      style={asCommunitySupport ? commonStyles.surfaceVariant : undefined}
    />
  );
};
