import React from 'react';

import {MenuAnchor} from '#src/Components/Menus/MenuAnchor';
import {AppIcons} from '#src/Enums/Icons';

interface UserFilterHeaderButtonProps {
  /** Accessibility label, e.g. "Only Your Events" or "My Items". */
  title: string;
  active: boolean;
  onPress: () => void;
}

/**
 * Header toggle that limits a list to the current user's own content. Blue while the limit is on.
 */
export const UserFilterHeaderButton = ({title, active, onPress}: UserFilterHeaderButtonProps) => {
  return <MenuAnchor title={title} active={active} iconName={AppIcons.user} onPress={onPress} />;
};
