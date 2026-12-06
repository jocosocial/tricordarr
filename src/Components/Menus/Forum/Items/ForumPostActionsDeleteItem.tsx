import React from 'react';
import {Menu} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';
import {alertDeletePost} from '#src/Libraries/Alerts/ForumAlerts';
import {useForumPostDeleteMutation} from '#src/Queries/Forum/ForumPostMutations';
import type {ForumData, PostData} from '#src/Structs/ControllerStructs';

interface ForumPostActionsDeleteItemProps {
  forumPost: PostData;
  closeMenu: () => void;
  forumData?: ForumData;
}

export const ForumPostActionsDeleteItem = ({forumPost, closeMenu, forumData}: ForumPostActionsDeleteItemProps) => {
  const deleteMutation = useForumPostDeleteMutation();

  const onPress = () => {
    alertDeletePost(() => {
      deleteMutation.mutate(
        {
          postID: forumPost.postID.toString(),
          forumID: forumData?.forumID,
          categoryID: forumData?.categoryID,
        },
        {
          onSettled: closeMenu,
        },
      );
    }, closeMenu);
  };

  return <Menu.Item dense={false} leadingIcon={AppIcons.postRemove} title={'Delete'} onPress={onPress} />;
};
