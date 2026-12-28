import type {FlashListRef} from '@shopify/flash-list';
import React, {forwardRef, useCallback} from 'react';
import {type RefreshControlProps, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';

import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {NoResultsFooter} from '#src/Components/Lists/Footers/NoResultsFooter';
import {QuartermasterListItem} from '#src/Components/Lists/Items/Quartermaster/QuartermasterListItem';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import type {QuartermasterData} from '#src/Structs/ControllerStructs';

interface QuartermasterFlashListProps {
  items: QuartermasterData[];
  /** First load of this result set. Shows a spinner in place of the empty-list footer. */
  isLoading?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  handleLoadNext?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  renderListHeader?: React.ComponentType<any>;
  /** Anchor the scroll buttons above a bottom-right FAB. */
  scrollButtonRaised?: boolean;
  /** The category, search and "mine" filter the list shows. See `AppFlashList`. */
  orderKey?: string;
  scrollToTopIntent?: number;
}

/** Outside the component, because a list that holds its order needs the same function on every render. */
const keyExtractor = (item: QuartermasterData) => item.itemID;

/**
 * List of Quartermastarr item rows with the standard loading, empty and end-of-list footers.
 */
const QuartermasterFlashListInner = (
  {
    items,
    isLoading,
    refreshControl,
    handleLoadNext,
    hasNextPage,
    isFetchingNextPage,
    renderListHeader,
    scrollButtonRaised,
    orderKey,
    scrollToTopIntent,
  }: QuartermasterFlashListProps,
  ref: React.ForwardedRef<FlashListRef<QuartermasterData>>,
) => {
  const renderItem = useCallback(({item}: {item: QuartermasterData}) => <QuartermasterListItem item={item} />, []);

  const renderListFooter = useCallback(() => {
    if (isLoading) {
      return (
        <PaddedContentView padTop={true}>
          <ActivityIndicator />
        </PaddedContentView>
      );
    }
    if (isFetchingNextPage) {
      return <LoadingNextFooter />;
    }
    if (items.length === 0) {
      return <NoResultsFooter />;
    }
    if (!hasNextPage) {
      return <EndResultsFooter />;
    }
    return <View />;
  }, [isLoading, isFetchingNextPage, items.length, hasNextPage]);

  return (
    <AppFlashList<QuartermasterData>
      ref={ref}
      renderItem={renderItem}
      data={items}
      keyExtractor={keyExtractor}
      handleLoadNext={handleLoadNext}
      refreshControl={refreshControl}
      renderListHeader={renderListHeader}
      renderListFooter={renderListFooter}
      scrollButtonRaised={scrollButtonRaised}
      restoreScroll
      // An edit moves an item to the top of the cache. The list keeps it where the user left it.
      holdOrder
      orderKey={orderKey}
      scrollToTopIntent={scrollToTopIntent}
    />
  );
};

/**
 * List of Quartermastarr item rows with the standard loading, empty, and end-of-results footers.
 */
export const QuartermasterFlashList = forwardRef(QuartermasterFlashListInner) as (
  props: QuartermasterFlashListProps & {ref?: React.ForwardedRef<FlashListRef<QuartermasterData>>},
) => ReturnType<typeof QuartermasterFlashListInner>;
