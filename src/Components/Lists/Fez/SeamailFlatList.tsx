import type {FlashListRef} from '@shopify/flash-list';
import React, {useCallback, useEffect, useRef} from 'react';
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
  /** When true, anchor the scroll buttons above a bottom-right FAB. */
  scrollButtonRaised?: boolean;
}

/**
 * A list of joined Fez chats (Seamail, private events, and LFGs). There are no previous pages.
 */
export const SeamailFlatList = (props: SeamailFlatListProps) => {
  const flatListRef = useRef<FlashListRef<FezData>>(null);
  const {enableSelection, setEnableSelection, selectedItems} = useSelection();
  const {getListSeparator, getListHeader, getListFooter} = useAppFlashList({
    data: props.fezList,
    hasNextPage: props.hasNextPage,
  });

  useEffect(() => {
    if (props.scrollToTopIntent) {
      flatListRef.current?.scrollToOffset({offset: 0, animated: false});
    }
  }, [props.scrollToTopIntent]);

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
      ref={flatListRef}
      refreshControl={props.refreshControl}
      renderItem={renderItem}
      data={props.fezList}
      keyExtractor={(item: FezData) => item.fezID}
      renderItemSeparator={getListSeparator}
      renderListHeader={getListHeader}
      renderListFooter={getListFooter}
      onScrollThreshold={props.onScrollThreshold}
      handleLoadNext={props.handleLoadNext}
      scrollButtonRaised={props.scrollButtonRaised}
      restoreScroll
      scrollsToTop={!enableSelection}
      // This is because FlashListV2 uses the first item for some internal anchoring.
      maintainVisibleContentPosition={{disabled: true}}
    />
  );
};
