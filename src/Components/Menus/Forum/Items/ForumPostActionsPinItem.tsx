import React from 'react';
import {Menu} from 'react-native-paper';

import {getStateLoadingIcon} from '#src/Components/Icons/StateLoadingIcon';
import {AppIcons} from '#src/Enums/Icons';
import {useForumPostPinMutation} from '#src/Queries/Forum/ForumPostPinMutations';
import type {ForumData, PostData} from '#src/Structs/ControllerStructs';

interface ForumPostActionsPinItemProps {
  forumPost: PostData;
  forumData?: ForumData;
  closeMenu: () => void;
  /** The user may pin only because they are a moderator, not because they started the thread. */
  moderatorOnly?: boolean;
}

/**
 * Pins or unpins a post within its thread. Shown with the moderator icon when the user may do it only as a moderator,
 * so the menu can tell it apart from the thread creator's own pin.
 */
export const ForumPostActionsPinItem = (props: ForumPostActionsPinItemProps) => {
  const pinMutation = useForumPostPinMutation();

  const handleFavorite = () => {
    const newValue = !props.forumPost.isPinned;
    // The mutation hook applies the optimistic update and rolls it back on error.
    pinMutation.mutate(
      {
        postID: props.forumPost.postID,
        forumID: props.forumData?.forumID,
        action: newValue ? 'pin' : 'unpin',
      },
      {
        onSettled: () => {
          props.closeMenu();
        },
      },
    );
  };

  return (
    <Menu.Item
      title={props.forumPost.isPinned ? 'Unpin' : 'Pin Post to Thread'}
      dense={false}
      leadingIcon={getStateLoadingIcon({
        isLoading: pinMutation.isPending,
        state: props.forumPost.isPinned,
        iconTrue: props.moderatorOnly ? AppIcons.moderator : AppIcons.unpin,
        iconFalse: props.moderatorOnly ? AppIcons.moderator : AppIcons.pin,
      })}
      // Menus stay open until onSettled closes them, so a mutation in flight is still tappable.
      // Without this a fast double-tap fires the toggle twice and can flip the state back. See #533.
      disabled={pinMutation.isPending}
      onPress={handleFavorite}
    />
  );
};
