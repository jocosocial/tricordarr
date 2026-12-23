import React, {useState} from 'react';

import {ForumCategoryFAB} from '#src/Components/Buttons/FloatingActionButtons/ForumCategoryFAB';
import {SelectionButtons} from '#src/Components/Buttons/SegmentedButtons/SelectionButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ForumThreadList} from '#src/Components/Lists/Forums/ForumThreadList';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {usePagination} from '#src/Hooks/List/usePagination';
import type {SetRefreshing} from '#src/Hooks/List/useRefresh';
import {usePane} from '#src/Navigation/Split/Panes';
import type {CategoryData, ForumListData} from '#src/Structs/ControllerStructs';

interface ForumThreadListViewProps {
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  enableFAB?: boolean;
  /** Raise the scroll buttons above a bottom-right FAB. Defaults to `enableFAB`, which says whether this view renders its own FAB. */
  scrollButtonRaised?: boolean;
  category?: CategoryData;
  setRefreshing: SetRefreshing;
  fetchNextPage: () => Promise<unknown>;
  fetchPreviousPage: () => Promise<unknown>;
  isFetchingNextPage: boolean;
  isFetchingPreviousPage: boolean;
  title?: string;
  refreshing: boolean;
  onRefresh: () => void;
  forumListData: ForumListData[];
  subtitle?: string;
  scrollToTopIntent?: number;
}

export const ForumThreadListView = ({
  hasNextPage,
  hasPreviousPage,
  enableFAB = false,
  scrollButtonRaised = enableFAB,
  category,
  setRefreshing,
  fetchNextPage,
  fetchPreviousPage,
  isFetchingNextPage,
  isFetchingPreviousPage,
  title,
  refreshing,
  onRefresh,
  forumListData,
  subtitle,
  scrollToTopIntent,
}: ForumThreadListViewProps) => {
  const {enableSelection} = useSelection();
  // The list pane's header already carries the title.
  const inListPane = usePane() === 'list';
  const {fromForumListData} = useSelectable();
  const [showFabLabel, setShowFabLabel] = useState(true);
  const onScrollThreshold = (hasScrolled: boolean) => setShowFabLabel(!hasScrolled);

  const {handleLoadNext, handleLoadPrevious} = usePagination({
    fetchNextPage,
    fetchPreviousPage,
    hasNextPage,
    hasPreviousPage,
    isFetchingNextPage,
    isFetchingPreviousPage,
    setRefreshing,
  });

  return (
    <>
      {enableSelection ? (
        <SelectionButtons items={forumListData.map(fromForumListData)} />
      ) : (
        !inListPane && <ListTitleView title={title} subtitle={subtitle} />
      )}
      <ForumThreadList
        forumListData={forumListData}
        handleLoadNext={handleLoadNext}
        handleLoadPrevious={handleLoadPrevious!}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        hasNextPage={hasNextPage}
        hasPreviousPage={hasPreviousPage}
        categoryID={category?.categoryID}
        onScrollThreshold={onScrollThreshold}
        scrollToTopIntent={scrollToTopIntent}
        scrollButtonRaised={scrollButtonRaised}
      />
      {enableFAB && category && <ForumCategoryFAB category={category} showLabel={showFabLabel} />}
    </>
  );
};
