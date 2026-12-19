import React from 'react';
import {Menu} from 'react-native-paper';

import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {getModerateResourcePath} from '#src/Libraries/ModerationNavigation';
import type {PostData} from '#src/Structs/ControllerStructs';

interface ForumPostActionsModerateItemProps {
  closeMenu: () => void;
  forumPost: PostData;
}

export const ForumPostActionsModerateItem = ({forumPost, closeMenu}: ForumPostActionsModerateItemProps) => {
  const {hasModerator} = usePrivilege();
  const openPath = useOpenPath();

  if (!hasModerator) {
    return null;
  }

  return (
    <Menu.Item
      title={'Moderate'}
      dense={false}
      leadingIcon={AppIcons.moderator}
      onPress={() => {
        closeMenu();
        openPath(getModerateResourcePath('forumpost', forumPost.postID.toString()));
      }}
    />
  );
};
