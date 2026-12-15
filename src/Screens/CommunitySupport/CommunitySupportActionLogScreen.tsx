import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useMemo} from 'react';

import {useCommunitySupportHelpHeaderButtons} from '#src/Components/Buttons/HeaderButtons/CommunitySupportHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {EndResultsFooter} from '#src/Components/Lists/Footers/EndResultsFooter';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {NoResultsFooter} from '#src/Components/Lists/Footers/NoResultsFooter';
import {CommunitySupportActionListItem} from '#src/Components/Lists/Items/CommunitySupport/CommunitySupportActionListItem';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePagination} from '#src/Hooks/List/usePagination';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportActionLogQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';
import type {CommunitySupportActionData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.communitySupportActionLogScreen>;

/**
 * The team-wide Community Support log: everything done to any report, newest first.
 */
const CommunitySupportActionLogScreenInner = ({navigation}: Props) => {
  const {data, refetch, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage} =
    useCommunitySupportActionLogQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {handleLoadNext} = usePagination({fetchNextPage, hasNextPage, isFetchingNextPage});
  const getNavButtons = useCommunitySupportHelpHeaderButtons();

  const actions = useMemo(() => data?.pages.flatMap(page => page.items) ?? [], [data]);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  const renderItem = useCallback(
    ({item}: {item: CommunitySupportActionData}) => (
      <CommunitySupportActionListItem action={item} openReportOnPress={true} />
    ),
    [],
  );
  const keyExtractor = useCallback((item: CommunitySupportActionData) => item.id, []);

  const renderListFooter = useCallback(() => {
    if (isFetchingNextPage) {
      return <LoadingNextFooter />;
    }
    if (actions.length === 0) {
      return <NoResultsFooter />;
    }
    if (!hasNextPage) {
      return <EndResultsFooter />;
    }
    return null;
  }, [isFetchingNextPage, actions.length, hasNextPage]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <AppFlashList<CommunitySupportActionData>
        renderItem={renderItem}
        data={actions}
        keyExtractor={keyExtractor}
        handleLoadNext={handleLoadNext}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListFooter={renderListFooter}
      />
    </AppView>
  );
};

export const CommunitySupportActionLogScreen = (props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportActionLogScreenInner {...props} />
    </CommunitySupportFeatureScreen>
  );
};
