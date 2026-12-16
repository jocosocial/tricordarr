import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {View} from 'react-native';

import {DailyReportFAB} from '#src/Components/Buttons/FloatingActionButtons/DailyReportFAB';
import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {NoResultsFooter} from '#src/Components/Lists/Footers/NoResultsFooter';
import {DailyReportListItem} from '#src/Components/Lists/Items/Admin/DailyReportListItem';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportsQuery} from '#src/Queries/Admin/DailyReportQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {DailyReportListData} from '#src/Structs/DailyReportStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminDailyReportsScreen>;

/**
 * TwitarrTeam list of daily reports, newest reporting period first.
 */
export const AdminDailyReportsScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyReportsScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDailyReportsScreenInner = ({navigation}: Props) => {
  const {commonStyles} = useStyles();
  const {data, refetch, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage} = useDailyReportsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage});
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminDailyReportsHelp());

  const reports = useMemo(() => data?.pages.flatMap(page => page.items) ?? [], [data]);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  const renderItem = useCallback(({item}: {item: DailyReportListData}) => <DailyReportListItem report={item} />, []);

  const keyExtractor = useCallback((item: DailyReportListData) => item.id, []);

  const renderListFooter = useCallback(() => {
    if (isFetchingNextPage) {
      return <LoadingNextFooter />;
    }
    if (reports.length === 0) {
      return <NoResultsFooter text={'No reports created'} />;
    }
    if (!hasNextPage) {
      return <EndResultsFooter />;
    }
    return <View />;
  }, [hasNextPage, isFetchingNextPage, reports.length]);

  return (
    <AppView>
      <View style={commonStyles.flex}>
        {isLoading ? (
          <LoadingView />
        ) : (
          <AppFlashList<DailyReportListData>
            data={reports}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            handleLoadNext={handleLoadNext}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderListFooter={renderListFooter}
            scrollButtonRaised={true}
          />
        )}
      </View>
      <DailyReportFAB />
    </AppView>
  );
};
