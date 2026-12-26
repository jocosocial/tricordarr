import React from 'react';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {UserDirectoryItemSwipeable} from '#src/Components/Swipeables/UserDirectoryItemSwipeable';
import {useIsOpenProfile} from '#src/Hooks/User/useIsOpenProfile';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserDirectoryListItemProps {
  userHeader: UserHeader;
  onPress: () => void;
  isFavorite: boolean;
  isMuted: boolean;
  isBlocked: boolean;
  /** The row is the current user, who can't favorite, mute, block or contact themselves. */
  isSelf: boolean;
}

/** A user found in the Directory, swipeable, and highlighted while their profile is open beside the list. */
export const UserDirectoryListItem = ({
  userHeader,
  onPress,
  isFavorite,
  isMuted,
  isBlocked,
  isSelf,
}: UserDirectoryListItemProps) => {
  const isOpen = useIsOpenProfile(userHeader.userID);

  return (
    <UserDirectoryItemSwipeable
      userHeader={userHeader}
      isFavorite={isFavorite}
      isMuted={isMuted}
      isBlocked={isBlocked}
      enabled={!isSelf}>
      <UserListItem userHeader={userHeader} onPress={onPress} isFavorite={isFavorite} isOpen={isOpen} />
    </UserDirectoryItemSwipeable>
  );
};
