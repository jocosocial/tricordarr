import React from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {ManagedRowSwipeable} from '#src/Components/Swipeables/ManagedRowSwipeable';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface AdminUserManageListProps {
  /** Heading of the group. Leave it out where the screen's title already says who these are. */
  title?: string;
  users: UserHeader[] | undefined;
  onPressUser: (user: UserHeader) => void;
  onAdd?: (user: UserHeader) => void;
  onRemove?: (user: UserHeader) => void;
  canModify: boolean;
  searchTestID: string;
  searchLabel: string;
  emptyText: string;
  /** What the swipe button that calls `onRemove` says. */
  removeText?: string;
  /** Disables add and remove while one of their mutations is in flight. */
  busy?: boolean;
  /** Whose removal is in flight. */
  removingUserID?: string;
}

/**
 * A group of users for access-level and role screens, with an optional search to add one and a swipe to remove one.
 */
export const AdminUserManageList = ({
  title,
  users,
  onPressUser,
  onAdd,
  onRemove,
  canModify,
  searchTestID,
  searchLabel,
  emptyText,
  removeText = 'Remove',
  busy = false,
  removingUserID,
}: AdminUserManageListProps) => {
  const {commonStyles} = useStyles();

  return (
    <RowGroup title={title}>
      {canModify && onAdd && (
        <View style={commonStyles.paddingBottomSmall}>
          <UserMatchSearchBar
            testID={searchTestID}
            label={searchLabel}
            excludeHeaders={users ?? []}
            excludeSelf={false}
            clearOnPress={true}
            onPress={onAdd}
            disabled={busy}
          />
        </View>
      )}
      {!users?.length && (
        <GroupContentRow>
          <Text>{emptyText}</Text>
        </GroupContentRow>
      )}
      {users?.map(user => (
        <ManagedRowSwipeable
          key={user.userID}
          removeAction={
            canModify && onRemove
              ? {
                  text: removeText,
                  iconName: AppIcons.delete,
                  testID: 'userManageRemove-button',
                  onPress: () => onRemove(user),
                  disabled: busy,
                  pending: removingUserID === user.userID,
                }
              : undefined
          }>
          <UserListItem userHeader={user} onPress={() => onPressUser(user)} />
        </ManagedRowSwipeable>
      ))}
    </RowGroup>
  );
};
