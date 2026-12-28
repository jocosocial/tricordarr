import React, {useCallback} from 'react';
import type {RefreshControlProps} from 'react-native';

import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {UserFlatListItem} from '#src/Components/Lists/Items/User/UserFlatListItem';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useAppFlashList} from '#src/Hooks/List/useAppFlashList';
import type {UserRelationMode} from '#src/Queries/Users/UserRelationConstants';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserFlatListProps {
  userHeaders: UserHeader[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  renderListHeader: () => React.ReactNode;
  onUserPress: (userHeader: UserHeader) => void;
  swipeableMode?: UserRelationMode;
}

/**
 * A virtualized list of users (e.g. favorites, blocks, mutes). Uses AppFlashList
 * with Divider separators and optional header/footer.
 */
export const UserFlatList = ({
  userHeaders,
  refreshControl,
  renderListHeader,
  onUserPress,
  swipeableMode,
}: UserFlatListProps) => {
  const {enableSelection, setEnableSelection, selectedItems} = useSelection();
  const {getListSeparator, getListHeader: getDividerHeader, getListFooter} = useAppFlashList({data: userHeaders});

  const renderItem = useCallback(
    ({item}: {item: UserHeader}) => (
      <UserFlatListItem
        userHeader={item}
        onPress={onUserPress}
        swipeableMode={swipeableMode}
        enableSelection={enableSelection}
        setEnableSelection={setEnableSelection}
        selected={selectedItems.some(s => s.id === item.userID)}
      />
    ),
    [onUserPress, swipeableMode, enableSelection, setEnableSelection, selectedItems],
  );

  const getListHeader = useCallback(() => {
    return (
      <>
        {renderListHeader()}
        {getDividerHeader()}
      </>
    );
  }, [renderListHeader, getDividerHeader]);

  // While selecting, the buttons are in the header, and on an iPad a tap there scrolls the list below to the top.
  return (
    <AppFlashList<UserHeader>
      refreshControl={refreshControl}
      renderItem={renderItem}
      data={userHeaders}
      keyExtractor={(item: UserHeader) => item.userID}
      renderItemSeparator={getListSeparator}
      renderListHeader={getListHeader}
      renderListFooter={getListFooter}
      restoreScroll
      scrollsToTop={!enableSelection}
      maintainVisibleContentPosition={{disabled: true}}
    />
  );
};
