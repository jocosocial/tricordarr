import React, {useCallback} from 'react';
import type {RefreshControlProps} from 'react-native';

import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {FezChatListItem} from '#src/Components/Lists/Items/Fez/FezChatListItem';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useAppFlashList} from '#src/Hooks/List/useAppFlashList';
import type {FezData} from '#src/Structs/ControllerStructs';

interface SeamailFlatListProps {
  fezList: FezData[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  onEndReached?: () => void;
  onScrollThreshold?: (condition: boolean) => void;
  hasNextPage?: boolean;
  handleLoadNext?: () => void;
  scrollToTopIntent?: number;
  /** The filters the list shows. See `AppFlashList`. */
  orderKey?: string;
  /** False for search results, which are a new list on every search. */
  holdOrder?: boolean;
  /** When true, anchor the scroll buttons above a bottom-right FAB. */
  scrollButtonRaised?: boolean;
}

/** Outside the component, because a list that holds its order needs the same function on every render. */
const keyExtractor = (item: FezData) => item.fezID;

const positionHoldingOff = {disabled: true};

/**
 * A list of joined Fez chats (Seamail, private events, and LFGs). There are no previous pages.
 */
export const SeamailFlatList = (props: SeamailFlatListProps) => {
  const {enableSelection, setEnableSelection, selectedItems} = useSelection();
  const holdOrder = props.holdOrder ?? true;
  const {getListSeparator, getListHeader, getListFooter} = useAppFlashList({
    data: props.fezList,
    hasNextPage: props.hasNextPage,
  });

  const renderItem = useCallback(
    ({item}: {item: FezData}) => (
      <FezChatListItem
        fez={item}
        enableSelection={enableSelection}
        setEnableSelection={setEnableSelection}
        selected={selectedItems.some(i => i.id === item.fezID)}
      />
    ),
    [enableSelection, setEnableSelection, selectedItems],
  );

  // While selecting, the buttons are in the header, and on an iPad a tap there scrolls the list below to the top.
  return (
    <AppFlashList<FezData>
      refreshControl={props.refreshControl}
      renderItem={renderItem}
      data={props.fezList}
      keyExtractor={keyExtractor}
      renderItemSeparator={getListSeparator}
      renderListHeader={getListHeader}
      renderListFooter={getListFooter}
      onScrollThreshold={props.onScrollThreshold}
      handleLoadNext={props.handleLoadNext}
      scrollButtonRaised={props.scrollButtonRaised}
      restoreScroll
      scrollsToTop={!enableSelection}
      holdOrder={holdOrder}
      orderKey={props.orderKey}
      // This is because FlashListV2 uses the first item for some internal anchoring.
      maintainVisibleContentPosition={holdOrder ? undefined : positionHoldingOff}
      scrollToTopIntent={props.scrollToTopIntent}
    />
  );
};
