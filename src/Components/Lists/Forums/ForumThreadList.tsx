import React, {useCallback} from 'react';
import type {RefreshControlProps} from 'react-native';

import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {ForumThreadListItem} from '#src/Components/Lists/Items/Forum/ForumThreadListItem';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useAppFlashList} from '#src/Hooks/List/useAppFlashList';
import type {ForumListData} from '#src/Structs/ControllerStructs';

interface ForumThreadListProps {
  refreshControl?: React.ReactElement<RefreshControlProps>;
  forumListData: ForumListData[];
  handleLoadNext: () => void;
  handleLoadPrevious?: () => void;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  categoryID?: string;
  keyExtractor?: (item: ForumListData) => string;
  onScrollThreshold?: (value: boolean) => void;
  scrollToTopIntent?: number;
  /** The sort and filter the list shows. See `AppFlashList`. */
  orderKey?: string;
  /** False for search results, which are a new list on every search. */
  holdOrder?: boolean;
  /** When true, anchor the scroll buttons above a bottom-right FAB. */
  scrollButtonRaised?: boolean;
}

/** Outside the component, because a list that holds its order needs the same function on every render. */
const forumKeyExtractor = (item: ForumListData) => item.forumID;

/**
 * A list of forum threads.
 */
export const ForumThreadList = ({
  forumListData,
  refreshControl,
  handleLoadNext,
  hasNextPage,
  hasPreviousPage,
  categoryID,
  keyExtractor = forumKeyExtractor,
  onScrollThreshold,
  scrollToTopIntent,
  orderKey,
  holdOrder = true,
  scrollButtonRaised,
}: ForumThreadListProps) => {
  const {enableSelection, setEnableSelection, selectedItems} = useSelection();
  const {getListSeparator, getListHeader, getListFooter} = useAppFlashList({
    data: forumListData,
    hasNextPage,
    hasPreviousPage,
  });

  const renderItem = useCallback(
    ({item}: {item: ForumListData}) => {
      return (
        <ForumThreadListItem
          forumListData={item}
          categoryID={categoryID}
          enableSelection={enableSelection}
          setEnableSelection={setEnableSelection}
          selected={selectedItems.some(i => i.id === item.forumID)}
        />
      );
    },
    [categoryID, enableSelection, selectedItems, setEnableSelection],
  );

  // While selecting, the buttons are in the header, and on an iPad a tap there scrolls the list below to the top.
  return (
    <AppFlashList<ForumListData>
      renderListHeader={getListHeader}
      renderListFooter={getListFooter}
      renderItem={renderItem}
      data={forumListData}
      onScrollThreshold={onScrollThreshold}
      keyExtractor={keyExtractor}
      refreshControl={refreshControl}
      handleLoadNext={handleLoadNext}
      renderItemSeparator={getListSeparator}
      scrollButtonRaised={scrollButtonRaised}
      restoreScroll
      scrollsToTop={!enableSelection}
      holdOrder={holdOrder}
      orderKey={orderKey}
      scrollToTopIntent={scrollToTopIntent}
    />
  );
};
