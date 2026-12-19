import React from 'react';
import {Menu} from 'react-native-paper';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PostData} from '#src/Structs/ControllerStructs';

interface ForumPostActionsShowThreadItemProps {
  forumPost: PostData;
  closeMenu: () => void;
}

/**
 * A forum post menu item that opens the thread the post belongs to.
 */
export const ForumPostActionsShowThreadItem = ({forumPost, closeMenu}: ForumPostActionsShowThreadItemProps) => {
  const openPath = useOpenPath();
  const {asPrivilegedUser} = useElevation();

  const onPress = () => {
    closeMenu();
    openPath(AppPaths.forumThreadPost(forumPost.postID, {asPrivilegedUser}));
  };
  return <Menu.Item dense={false} leadingIcon={AppIcons.forum} title={'View In Thread'} onPress={onPress} />;
};
