import {useMemo, useState} from 'react';

import {useSafePagination} from '#src/Hooks/List/useSafePagination';
import {type PerformerType, usePerformersQuery} from '#src/Queries/Performer/PerformerQueries';

/**
 * The state of a performer search, for `SearchBarBase` and whatever shows the results. The query only runs once the user
 * submits a search (search icon or keyboard return), matching the other search bars in the app.
 */
export const usePerformerSearch = (performerType: PerformerType) => {
  const [queryEnable, setQueryEnable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const {data, refetch, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage} = usePerformersQuery({
    performerType: performerType,
    search: searchQuery,
    options: {
      enabled: queryEnable,
    },
  });
  const onChangeSearch = (query: string) => {
    if (query !== searchQuery) {
      setQueryEnable(false);
    }
    setSearchQuery(query);
  };

  const onSearch = () => {
    setQueryEnable(true);
  };

  const onClear = () => {
    setQueryEnable(false);
    setSearchQuery('');
  };

  const performers = useMemo(() => {
    if (!data || !queryEnable) {
      return [];
    }
    return data.pages.flatMap(p => p.performers);
  }, [data, queryEnable]);

  const {safeHandleLoadNext, effectiveHasNextPage} = useSafePagination({
    searchQuery,
    minLength: 3,
    hasNextPage: hasNextPage ?? false,
    itemsLength: performers.length,
    fetchNextPage: () => {
      if (!isFetchingNextPage && queryEnable) {
        void fetchNextPage();
      }
    },
  });

  return {
    searchQuery,
    onSearch,
    onChangeSearch,
    onClear,
    performers,
    refetch,
    isFetching,
    isFetchingNextPage,
    /** Whether the results are those of the text in the search bar. False until it is submitted and answered. */
    hasResults: queryEnable && !!data,
    hasNextPage: effectiveHasNextPage,
    loadNextPage: safeHandleLoadNext,
  };
};
