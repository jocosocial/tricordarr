import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {KaraokeSongList} from '#src/Components/Lists/Karaoke/KaraokeSongList';
import {KaraokeSearchBar} from '#src/Components/Search/KaraokeSearchBar';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import type {KaraokeSearchInput} from '#src/Hooks/Karaoke/useKaraokeSearchInput';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {isKaraokeSearchAllowed} from '#src/Libraries/Karaoke/KaraokeSearch';
import {useKaraokeLatestQuery} from '#src/Queries/Karaoke/KaraokeQueries';

interface KaraokePerformanceListViewProps {
  /** The box that searches the history, when the user has turned it on. */
  search?: KaraokeSearchInput;
  /** One of the page's columns: a section heading, and the list keeps its own place when the header is tapped. */
  isColumn: boolean;
  /** Keep the scroll buttons clear of a FAB below the list. */
  scrollButtonRaised?: boolean;
}

const styles = StyleSheet.create({
  container: {flex: 1},
});

/**
 * The recent performances, newest first, with pull to refresh and the next page on reaching the end. The phone screen
 * and the two column page both draw it, and the caller keeps the search text, so it survives a change between the two.
 */
export const KaraokePerformanceListView = ({search, isColumn, scrollButtonRaised}: KaraokePerformanceListViewProps) => {
  const submittedQuery = search?.submittedQuery ?? '';
  const {data, refetch, isFetching, hasNextPage, fetchNextPage, isFetchingNextPage} = useKaraokeLatestQuery({
    search: search && isKaraokeSearchAllowed(submittedQuery) ? submittedQuery : undefined,
  });

  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  });

  const items = useMemo(
    () =>
      data
        ? flattenPagesUnique(
            data,
            p => p.songs,
            s => `${s.songID}-${s.time}-${s.performers}`,
          )
        : [],
    [data],
  );

  // The list is drawn again when the page gains or loses its second column, so it restores its place.
  return (
    <View style={styles.container}>
      <ListTitleView title={'Recent Performances'} align={isColumn ? 'left' : 'center'} />
      {search && (
        <KaraokeSearchBar
          searchQuery={search.searchQuery}
          onChangeSearch={search.setSearchQuery}
          onSearch={search.onSearch}
          onClear={search.onClear}
          placeholder={'Search History'}
          loading={isFetching && !isFetchingNextPage}
        />
      )}
      <KaraokeSongList
        items={items}
        swipeableEnabled={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        handleLoadNext={handleLoadNext}
        scrollButtonRaised={scrollButtonRaised}
        scrollsToTop={isColumn ? false : undefined}
        restoreScroll={true}
      />
    </View>
  );
};
