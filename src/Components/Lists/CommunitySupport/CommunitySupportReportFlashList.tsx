import type {FlashListRef} from '@shopify/flash-list';
import React, {forwardRef, useCallback} from 'react';
import {type RefreshControlProps, View} from 'react-native';

import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {NoResultsFooter} from '#src/Components/Lists/Footers/NoResultsFooter';
import {CommunitySupportReportListItem} from '#src/Components/Lists/Items/CommunitySupport/CommunitySupportReportListItem';
import type {CommunitySupportReportListData} from '#src/Structs/ControllerStructs';

interface CommunitySupportReportFlashListProps {
  reports: CommunitySupportReportListData[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  handleLoadNext?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  /** Anchor the scroll buttons above a bottom-right FAB. */
  scrollButtonRaised?: boolean;
}

/**
 * List of Community Support report rows with the standard loading, empty and end-of-list footers.
 */
const CommunitySupportReportFlashListInner = (
  {
    reports,
    refreshControl,
    handleLoadNext,
    hasNextPage,
    isFetchingNextPage,
    scrollButtonRaised,
  }: CommunitySupportReportFlashListProps,
  ref: React.ForwardedRef<FlashListRef<CommunitySupportReportListData>>,
) => {
  const renderItem = useCallback(
    ({item}: {item: CommunitySupportReportListData}) => <CommunitySupportReportListItem report={item} />,
    [],
  );

  const keyExtractor = useCallback((item: CommunitySupportReportListData) => item.id, []);

  const renderListFooter = useCallback(() => {
    if (isFetchingNextPage) {
      return <LoadingNextFooter />;
    }
    if (reports.length === 0) {
      return <NoResultsFooter />;
    }
    if (!hasNextPage) {
      return <EndResultsFooter />;
    }
    return <View />;
  }, [isFetchingNextPage, reports.length, hasNextPage]);

  return (
    <AppFlashList<CommunitySupportReportListData>
      ref={ref}
      renderItem={renderItem}
      data={reports}
      keyExtractor={keyExtractor}
      handleLoadNext={handleLoadNext}
      refreshControl={refreshControl}
      renderListFooter={renderListFooter}
      scrollButtonRaised={scrollButtonRaised}
    />
  );
};

/**
 * List of Community Support report rows with the standard loading, empty, and end-of-results footers.
 */
export const CommunitySupportReportFlashList = forwardRef(CommunitySupportReportFlashListInner) as (
  props: CommunitySupportReportFlashListProps & {
    ref?: React.ForwardedRef<FlashListRef<CommunitySupportReportListData>>;
  },
) => ReturnType<typeof CommunitySupportReportFlashListInner>;
