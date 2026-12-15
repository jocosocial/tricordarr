import type {StackNavigationProp} from '@react-navigation/stack';
import React from 'react';
import {Item} from 'react-navigation-header-buttons';

import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface ForumThreadPinnedPostsItemProps {
  navigation: StackNavigationProp<CommonStackParamList>;
  forumID: string;
}

export const ForumThreadPinnedPostsItem = ({forumID}: ForumThreadPinnedPostsItemProps) => {
  const openPath = useOpenPath();
  return (
    <Item
      title={'Pinned Posts'}
      iconName={AppIcons.pin}
      onPress={() => {
        openPath(AppPaths.forumPostPinned(forumID));
      }}
    />
  );
};
