import type {FlashListRef} from '@shopify/flash-list';
import React, {useRef} from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {PerformerFlashList} from '#src/Components/Lists/Performer/PerformerFlashList';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {usePerformerSearch} from '#src/Hooks/Performer/usePerformerSearch';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface PerformerSearchBarProps {
  performerType: PerformerType;
  /** Called when a result is tapped. Should be a stable reference. */
  onPress: (header: PerformerHeaderData) => void;
}

/**
 * Search bar and results grid for the official or shadow performer list.
 */
export const PerformerSearchBar = ({performerType, onPress}: PerformerSearchBarProps) => {
  const {
    searchQuery,
    onSearch,
    onChangeSearch,
    onClear,
    performers,
    refetch,
    isFetching,
    isFetchingNextPage,
    loadNextPage,
  } = usePerformerSearch(performerType);
  const listRef = useRef<FlashListRef<PerformerHeaderData>>(null);
  const {refreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  return (
    <>
      <SearchBarBase
        testID={'performerSearch-input'}
        placeholder={'Search Performers'}
        searchQuery={searchQuery}
        onSearch={onSearch}
        onChangeSearch={onChangeSearch}
        onClear={onClear}
        loading={isFetching && !isFetchingNextPage}
      />
      <PerformerFlashList
        ref={listRef}
        items={performers}
        handleLoadNext={loadNextPage}
        onPress={onPress}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={!!searchQuery} />}
      />
    </>
  );
};
