import React from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BoardgameFlatList} from '#src/Components/Lists/Boardgames/BoardgameFlatList';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {AppView} from '#src/Components/Views/AppView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useSafePagination} from '#src/Hooks/List/useSafePagination';
import {flattenPagesUnique} from '#src/Libraries/CacheReduction';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useBoardgamesQuery} from '#src/Queries/Boardgames/BoardgameQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export const BoardgameSearchScreen = () => {
  return (
    <MaintenanceModeScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.boardgameHelpScreen}>
        <DisabledFeatureScreen feature={SwiftarrFeature.gameslist} urlPath={'/boardgames'}>
          <BoardgameSearchScreenInner />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </MaintenanceModeScreen>
  );
};

const BoardgameSearchScreenInner = () => {
  const {commonStyles} = useStyles();
  const [queryEnable, setQueryEnable] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const {data, hasNextPage, fetchNextPage, isFetching, isFetchingNextPage, refetch} = useBoardgamesQuery({
    search: searchQuery,
    options: {
      enabled: queryEnable,
    },
  });

  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  const onSearch = () => {
    setQueryEnable(true);
    setRefreshing(true);
  };

  const onClear = () => {
    setSearchQuery('');
    // remove() was deprecated in react-query v5. Do we still need to do that?
  };

  const onChangeSearch = (query: string) => {
    if (query !== searchQuery) {
      setQueryEnable(false);
    }
    setSearchQuery(query);
  };

  const items = searchQuery
    ? data
      ? flattenPagesUnique(
          data,
          p => p.gameArray,
          g => g.gameID,
        )
      : []
    : [];

  const {safeHandleLoadNext, effectiveHasNextPage} = useSafePagination({
    searchQuery,
    minLength: 3,
    hasNextPage: hasNextPage ?? false,
    itemsLength: items.length,
    fetchNextPage,
  });

  return (
    <AppView>
      <SearchBarBase
        testID={'boardgameSearch-input'}
        searchQuery={searchQuery}
        onClear={onClear}
        onSearch={onSearch}
        onChangeSearch={onChangeSearch}
        style={commonStyles.marginBottom}
        loading={isFetching && !isFetchingNextPage}
      />
      <BoardgameFlatList
        items={items}
        hasNextPage={effectiveHasNextPage}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={!!searchQuery} />}
        handleLoadNext={safeHandleLoadNext}
      />
    </AppView>
  );
};
