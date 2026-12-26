import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {KaraokeSongList} from '#src/Components/Lists/Karaoke/KaraokeSongList';
import {KaraokeSearchBar} from '#src/Components/Search/KaraokeSearchBar';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import type {KaraokeSearchInput} from '#src/Hooks/Karaoke/useKaraokeSearchInput';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {isKaraokeSearchAllowed} from '#src/Libraries/Karaoke/KaraokeSearch';
import {useKaraokeSongsQuery} from '#src/Queries/Karaoke/KaraokeQueries';

interface KaraokeSongLibraryViewProps {
  /** Only the viewer's favorites. Needs a logged in viewer. */
  favorite: boolean;
  /** The search box over the songs. Without it the list shows every song the filter allows. */
  search?: KaraokeSearchInput;
  title?: string;
  /** Controls between the title and the search box, such as the favorites filter. */
  controls?: ReactNode;
  /** One of the page's columns: a section heading, and the list keeps its own place when the header is tapped. */
  isColumn?: boolean;
}

const styles = StyleSheet.create({
  container: {flex: 1},
});

/**
 * The song library: songs that match a search, or the viewer's favorites, with pull to refresh and the next page on
 * reaching the end. The phone's Search and Favorites screens and the two column page all draw it.
 */
export const KaraokeSongLibraryView = ({
  favorite,
  search,
  title,
  controls,
  isColumn = false,
}: KaraokeSongLibraryViewProps) => {
  const submittedQuery = search?.submittedQuery ?? '';
  // A search Swiftarr refuses is left out, so the favorites still show rather than an error.
  const {data, refetch, isLoading, isFetching, hasNextPage, fetchNextPage, isFetchingNextPage} = useKaraokeSongsQuery({
    favorite,
    search: isKaraokeSearchAllowed(submittedQuery) ? submittedQuery : undefined,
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
            s => s.songID,
          )
        : [],
    [data],
  );

  // With a search box its spinner shows the first load, and the box stays where the user is typing.
  if (isLoading && !search) {
    return <LoadingView />;
  }

  return (
    <View style={styles.container}>
      <ListTitleView title={title} align={isColumn ? 'left' : 'center'} />
      {controls}
      {search && (
        <KaraokeSearchBar
          searchQuery={search.searchQuery}
          onChangeSearch={search.setSearchQuery}
          onSearch={search.onSearch}
          onClear={search.onClear}
          loading={isFetching && !isFetchingNextPage}
        />
      )}
      <KaraokeSongList
        items={items}
        swipeableEnabled={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        handleLoadNext={handleLoadNext}
        scrollsToTop={isColumn ? false : undefined}
      />
    </View>
  );
};
