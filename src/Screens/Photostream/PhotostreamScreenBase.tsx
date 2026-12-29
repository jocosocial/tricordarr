import type {FlashListRef} from '@shopify/flash-list';
import type {InfiniteData, UseInfiniteQueryResult} from '@tanstack/react-query';
import type {AxiosError} from 'axios';
import React, {type ReactNode, useCallback, useEffect, useMemo, useRef} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {PhotostreamFAB} from '#src/Components/Buttons/FloatingActionButtons/PhotostreamFAB';
import {PhotostreamCard} from '#src/Components/Cards/Photostream/PhotostreamCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useGridScrollAnchor} from '#src/Hooks/List/useGridScrollAnchor';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopSignal} from '#src/Hooks/List/useScrollToTopSignal';
import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';
import type {PaginationQueryParams} from '#src/Queries/Pagination';
import type {ErrorResponse, PhotostreamImageData, PhotostreamListData} from '#src/Structs/ControllerStructs';

interface PhotostreamScreenBaseProps {
  queryResult: UseInfiniteQueryResult<
    InfiniteData<PhotostreamListData, PaginationQueryParams>,
    AxiosError<ErrorResponse>
  >;
  titleView?: ReactNode;
  showFAB?: boolean;
  onScrollThreshold?: (condition: boolean) => void;
  flashListRef?: React.RefObject<FlashListRef<PhotostreamImageData> | null>;
}

/** Narrowest a photo card gets (dp) before the stream drops a column. */
const PHOTO_CARD_MIN_WIDTH = 320;

/**
 * The photo stream, shared by the whole stream and the per event and per user streams. A compact layout is a single
 * column of edge to edge photos; wider ones are spaced, outlined cards in as many columns as fit. A new upload lands
 * at the top and rotating keeps the user's place.
 */
export const PhotostreamScreenBase = ({
  queryResult,
  titleView,
  showFAB = false,
  onScrollThreshold,
  flashListRef: externalFlashListRef,
}: PhotostreamScreenBaseProps) => {
  const {data, refetch, isFetchingNextPage, hasNextPage, fetchNextPage, isFetching} = queryResult;
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });
  const width = useAvailableWidth();
  // Cards are at least PHOTO_CARD_MIN_WIDTH wide with 16 between them and at the edges. Compact is a single column
  // with nothing at its sides, so photos reach the edges. A numColumns change remounts the list; useGridScrollAnchor
  // keeps the place.
  const {isCompact} = useFormFactor();
  const {commonStyles} = useStyles();
  const numColumns = isCompact ? 1 : getGridColumnCount({width, minItemWidth: PHOTO_CARD_MIN_WIDTH});
  // Cells add 8 on every side, so the list's 8 side padding makes the 16 margin that the 16 gap matches.
  const styles = useMemo(
    () =>
      StyleSheet.create({
        cell: isCompact ? {...commonStyles.paddingBottomSmall} : {...commonStyles.paddingSmall},
        listContent: isCompact ? {} : {...commonStyles.paddingHorizontalSmall},
      }),
    [commonStyles, isCompact],
  );
  const {listKey, initialScrollIndex, onViewableItemsChanged, viewabilityConfig} = useGridScrollAnchor(numColumns);
  const internalFlashListRef = useRef<FlashListRef<PhotostreamImageData>>(null);
  const flashListRef = externalFlashListRef || internalFlashListRef;
  const scrollToTopIntent = useScrollToTopSignal();

  // Scroll to top when something asks this screen to (an upload, a press on its focused tab).
  useEffect(() => {
    if (scrollToTopIntent) {
      flashListRef.current?.scrollToOffset({offset: 0, animated: false});
    }
  }, [scrollToTopIntent, flashListRef]);

  const renderItem = useCallback(
    ({item}: {item: PhotostreamImageData}) => (
      <View style={styles.cell}>
        <PhotostreamCard item={item} />
      </View>
    ),
    [styles.cell],
  );
  const keyExtractor = useCallback((item: PhotostreamImageData) => item.postID.toString(), []);

  const streamList = useMemo(() => data?.pages.flatMap(p => p.photos), [data?.pages]);

  if (!streamList || streamList.length === 0) {
    return (
      <AppView>
        <ScrollingContentView
          isStack={!!titleView}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          {titleView}
          <PaddedContentView padTop={!!titleView}>
            <Text>No photos to display</Text>
          </PaddedContentView>
        </ScrollingContentView>
        {showFAB && <PhotostreamFAB />}
      </AppView>
    );
  }

  return (
    <AppView contentWidth={numColumns > 1 ? 'full' : 'reading'}>
      {titleView}
      <AppFlashList
        key={listKey}
        initialScrollIndex={initialScrollIndex}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        ref={flashListRef}
        numColumns={numColumns}
        renderItem={renderItem}
        data={streamList}
        onScrollThreshold={onScrollThreshold}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        handleLoadNext={handleLoadNext}
        keyExtractor={keyExtractor}
        renderListFooter={EndResultsFooter}
        scrollButtonRaised={showFAB}
        contentContainerStyle={styles.listContent}
        // FlashList v2 enables maintainVisibleContentPosition by default, which holds the
        // user's scroll position when content is added at the top. An upload prepends into
        // this list (usePhotostreamCacheReducer), so that default would park the new photo
        // just above the viewport and undo the scrollToTopIntent effect above.
        maintainVisibleContentPosition={{disabled: true}}
      />
      {showFAB && <PhotostreamFAB showLabel={true} />}
    </AppView>
  );
};
