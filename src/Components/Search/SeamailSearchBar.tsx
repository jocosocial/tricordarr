import React, {useEffect, useState} from 'react';
import {Keyboard} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SeamailFlatList} from '#src/Components/Lists/Fez/SeamailFlatList';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {useSeamailFilter} from '#src/Context/Contexts/SeamailFilterContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useSafePagination} from '#src/Hooks/List/useSafePagination';
import {useFezListQuery} from '#src/Queries/Fez/FezQueries';
import type {FezData} from '#src/Structs/ControllerStructs';

export const SeamailSearchBar = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [queryEnable, setQueryEnable] = useState(false);
  const {fezType} = useSeamailFilter();
  const {data, refetch, isFetching, isFetchingNextPage, fetchNextPage, hasNextPage} = useFezListQuery({
    endpoint: 'joined',
    fezType,
    search: searchQuery,
    options: {
      enabled: queryEnable,
    },
  });
  const {commonStyles} = useStyles();
  const [fezList, setFezList] = useState<FezData[]>([]);
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  const onChangeSearch = (query: string) => {
    setSearchQuery(query);
    setQueryEnable(false);
  };
  const onClear = () => {
    setFezList([]);
    setQueryEnable(false);
  };
  const onSearch = () => {
    setQueryEnable(true);
    void refetch();
    Keyboard.dismiss();
  };

  const {safeHandleLoadNext} = useSafePagination({
    searchQuery,
    minLength: 3,
    hasNextPage: hasNextPage ?? false,
    itemsLength: fezList.length,
    fetchNextPage: () => {
      if (!isFetchingNextPage && queryEnable) {
        setRefreshing(true);
        void fetchNextPage().finally(() => setRefreshing(false));
      }
    },
  });

  useEffect(() => {
    if (data && queryEnable) {
      let fezDataList: FezData[] = [];
      data.pages.map(page => {
        fezDataList = fezDataList.concat(page.fezzes);
      });
      setFezList(fezDataList);
    }
  }, [data, queryEnable]);

  return (
    <>
      <SearchBarBase
        testID={'seamailSearch-input'}
        placeholder={'Search seamail messages'}
        onSearch={onSearch}
        onChangeSearch={onChangeSearch}
        searchQuery={searchQuery}
        onClear={onClear}
        style={commonStyles.marginBottom}
        loading={isFetching && !isFetchingNextPage}
      />
      <SeamailFlatList
        fezList={fezList}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={safeHandleLoadNext}
      />
    </>
  );
};
