import React from 'react';
import {Item} from 'react-navigation-header-buttons';

import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ForumData, ForumListData} from '#src/Structs/ControllerStructs';

interface ForumThreadSearchPostsItemProps {
  forum: ForumListData | ForumData;
}

/**
 * A thread menu item that opens a post search limited to that thread.
 */
export const ForumThreadSearchPostsItem = ({forum}: ForumThreadSearchPostsItemProps) => {
  const openPath = useOpenPath();

  return (
    <Item
      title={'Search Posts'}
      iconName={AppIcons.postSearch}
      onPress={() => openPath(AppPaths.forumPostSearch({forumID: forum.forumID}))}
    />
  );
};
