import React, {useCallback, useEffect, useState} from 'react';
import {Keyboard, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ForumThreadList} from '#src/Components/Lists/Forums/ForumThreadList';
import {ForumThreadScreenSortMenu} from '#src/Components/Menus/Forum/ForumThreadScreenSortMenu';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {useForumFilter} from '#src/Context/Contexts/ForumFilterContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {ForumSortHelpers} from '#src/Helpers/Enums/ForumSortFilterHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useSafePagination} from '#src/Hooks/List/useSafePagination';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumSearchQuery} from '#src/Queries/Forum/ForumThreadSearchQueries';
import type {ForumListData} from '#src/Structs/ControllerStructs';

interface Props {
  /** Limits the search to one category. */
  categoryID?: string;
}

export const ForumThreadSearchBar = (props: Props) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [enable, setEnable] = useState(false);
  const {forumSortOrder} = useForumFilter();
  const {
    data,
    refetch,
    hasNextPage,
    hasPreviousPage,
    fetchPreviousPage,
    fetchNextPage,
    isFetchingPreviousPage,
    isFetchingNextPage,
    isFetching,
  } = useForumSearchQuery(
    {
      search: searchQuery,
      sort: ForumSortHelpers.toListSort(forumSortOrder),
      category: props.categoryID ? [props.categoryID] : undefined,
    },
    {
      enabled: enable,
    },
  );
  const {commonStyles} = useStyles();
  const [forumList, setForumList] = useState<ForumListData[]>([]);
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });

  const onChangeSearch = (query: string) => {
    setSearchQuery(query);
    setEnable(false);
  };
  const onClear = () => {
    setEnable(false);
    setForumList([]);
  };

  const onSearch = () => {
    setEnable(true);
    void refetch();
    Keyboard.dismiss();
  };

  const {safeHandleLoadNext, effectiveHasNextPage} = useSafePagination({
    searchQuery,
    minLength: 3,
    hasNextPage: hasNextPage ?? false,
    itemsLength: forumList.length,
    fetchNextPage: () => {
      if (!isFetchingNextPage) {
        setRefreshing(true);
        void fetchNextPage().finally(() => setRefreshing(false));
      }
    },
  });

  const handleLoadPrevious = () => {
    if (!isFetchingPreviousPage && hasPreviousPage) {
      setRefreshing(true);
      void fetchPreviousPage().finally(() => setRefreshing(false));
    }
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <ForumThreadScreenSortMenu />
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => {
              openPath(AppPaths.forumThreadSearchHelp());
            }}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    commonNavigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, commonNavigation]);

  useEffect(() => {
    if (data && data.pages) {
      setForumList(data.pages.flatMap(p => p.forumThreads));
    }
  }, [data]);

  return (
    <>
      <SearchBarBase
        testID={'forumThreadSearch-input'}
        searchQuery={searchQuery}
        onSearch={onSearch}
        onChangeSearch={onChangeSearch}
        onClear={onClear}
        loading={isFetching && !isFetchingNextPage && !isFetchingPreviousPage}
      />
      <View style={[commonStyles.flex]}>
        <ForumThreadList
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={!!searchQuery} />}
          forumListData={forumList}
          handleLoadNext={safeHandleLoadNext}
          handleLoadPrevious={handleLoadPrevious}
          hasNextPage={effectiveHasNextPage}
          hasPreviousPage={hasPreviousPage}
        />
      </View>
    </>
  );
};
