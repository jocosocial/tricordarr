import React, {type Dispatch, memo, type SetStateAction, useCallback} from 'react';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {UserListItemSwipeable} from '#src/Components/Swipeables/UserListItemSwipeable';
import {useIsOpenProfile} from '#src/Hooks/User/useIsOpenProfile';
import type {UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserFlatListItemProps {
  userHeader: UserHeader;
  onPress: (userHeader: UserHeader) => void;
  swipeableMode?: UserRelationMode;
  enableSelection: boolean;
  setEnableSelection: Dispatch<SetStateAction<boolean>>;
  selected: boolean;
}

/**
 * FlashList row for user relation lists. Owns the swipeable wrapper so
 * UserListItem can stay swipe-free for search, participants, and other screens.
 */
const UserFlatListItemInternal = ({
  userHeader,
  onPress,
  swipeableMode,
  enableSelection,
  setEnableSelection,
  selected,
}: UserFlatListItemProps) => {
  const isOpen = useIsOpenProfile(userHeader.userID);
  const handlePress = useCallback(() => onPress(userHeader), [onPress, userHeader]);

  const listItem = (
    <UserListItem
      userHeader={userHeader}
      onPress={handlePress}
      enableSelection={enableSelection}
      setEnableSelection={setEnableSelection}
      selected={selected}
      isOpen={isOpen}
    />
  );

  if (swipeableMode) {
    return (
      <UserListItemSwipeable userHeader={userHeader} mode={swipeableMode} enabled={!enableSelection}>
        {listItem}
      </UserListItemSwipeable>
    );
  }

  return listItem;
};

export const UserFlatListItem = memo(UserFlatListItemInternal);
