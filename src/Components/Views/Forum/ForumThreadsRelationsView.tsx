import pluralize from 'pluralize';
import React, {useEffect, useMemo} from 'react';

import {ForumEmptyListView} from '#src/Components/Views/Forum/ForumEmptyListView';
import {ForumThreadListView} from '#src/Components/Views/Forum/ForumThreadListView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useForumFilter} from '#src/Context/Contexts/ForumFilterContext';
import {ForumSortHelpers} from '#src/Helpers/Enums/ForumSortFilterHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {type ForumRelationQueryType, useForumRelationQuery} from '#src/Queries/Forum/ForumThreadRelationQueries';
import type {CategoryData, ForumListData} from '#src/Structs/ControllerStructs';

interface Props {
  relationType: ForumRelationQueryType;
  category?: CategoryData;
  title?: string;
  onDataChange?: (data: ForumListData[]) => void;
  scrollToTopIntent?: number;
  /** Raise the scroll buttons above a bottom-right FAB that this view does not render. */
  scrollButtonRaised?: boolean;
}

/**
 * View for lists of forum threads where the user has a relation to them. Examples:
 * All of your Favorites/Muted/Unread/Owned threads.
 *
 * Also used when a filter is being applied to a list of threads within a category.
 * Example: "Favorites in the "General" category"
 */
export const ForumThreadsRelationsView = ({
  relationType,
  category,
  title,
  onDataChange,
  scrollToTopIntent,
  scrollButtonRaised,
}: Props) => {
  const {forumSortOrder, forumSortDirection} = useForumFilter();
  const listSort = ForumSortHelpers.toListSort(forumSortOrder);
  const {
    data,
    refetch,
    isLoading,
    isFetching,
    hasPreviousPage,
    fetchPreviousPage,
    isFetchingPreviousPage,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useForumRelationQuery(relationType, {
    ...(category ? {cat: category.categoryID} : undefined),
    ...(listSort ? {sort: listSort} : undefined),
    ...(forumSortDirection ? {order: forumSortDirection} : undefined),
  });
  const {refreshing, onRefresh} = useRefresh({
    refresh: refetch,
    isRefreshing: isFetching,
  });
  // Derived while rendering, so the list never has a new sort or refresh state with the rows of the last one.
  const forumListData = useMemo<ForumListData[]>(() => data?.pages.flatMap(p => p.forumThreads || []) ?? [], [data]);

  useEffect(() => {
    if (data) {
      onDataChange?.(forumListData);
    }
  }, [data, forumListData, onDataChange]);

  if (isLoading || !data) {
    return <LoadingView />;
  }

  // Read from the first page, which says the list is empty before any rows are derived.
  if (data && data.pages[0].forumThreads.length === 0) {
    // Keep the category's title, as the populated list does, so an empty list still says what it is limited to.
    return (
      <>
        {title && <ListTitleView title={title} subtitle={'0 forums'} />}
        <ForumEmptyListView refreshing={refreshing} onRefresh={onRefresh} />
      </>
    );
  }

  return (
    <ForumThreadListView
      fetchPreviousPage={fetchPreviousPage}
      fetchNextPage={fetchNextPage}
      hasPreviousPage={hasPreviousPage}
      hasNextPage={hasNextPage}
      forumListData={forumListData}
      category={category}
      isFetchingPreviousPage={isFetchingPreviousPage}
      title={title}
      isFetchingNextPage={isFetchingNextPage}
      refreshing={refreshing}
      onRefresh={onRefresh}
      enableFAB={false}
      subtitle={`${data.pages[0].paginator.total} ${pluralize('forum', data.pages[0].paginator.total)}`}
      scrollToTopIntent={scrollToTopIntent}
      orderKey={`${listSort}/${forumSortDirection}`}
      scrollButtonRaised={scrollButtonRaised}
    />
  );
};
