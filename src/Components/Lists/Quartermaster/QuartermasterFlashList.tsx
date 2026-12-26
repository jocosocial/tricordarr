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
}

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
  }: QuartermasterFlashListProps,
  ref: React.ForwardedRef<FlashListRef<QuartermasterData>>,
) => {
  const renderItem = useCallback(({item}: {item: QuartermasterData}) => <QuartermasterListItem item={item} />, []);

  const keyExtractor = useCallback((item: QuartermasterData) => item.itemID, []);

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
      // FlashList v2 holds the first visible row in place when rows appear above it. Switching Have/Need, My Items
      // or the search swaps the result set, so that would leave the list scrolled down by the inserted rows.
      maintainVisibleContentPosition={{disabled: true}}
    />
  );
};

/**
 * List of Quartermastarr item rows with the standard loading, empty, and end-of-results footers.
 */
export const QuartermasterFlashList = forwardRef(QuartermasterFlashListInner) as (
  props: QuartermasterFlashListProps & {ref?: React.ForwardedRef<FlashListRef<QuartermasterData>>},
) => ReturnType<typeof QuartermasterFlashListInner>;
