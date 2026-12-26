import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {getEventFeedbackResponseRate} from '#src/Libraries/Admin/EventFeedbackCsv';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFeedbackStatsQuery} from '#src/Queries/Admin/EventFeedbackQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * Shadow event and feedback response statistics for TwitarrTeam.
 */
export const AdminEventFeedbackStatsScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.eventFeedback} onlyWhenOffForAll={true}>
          <AdminEventFeedbackStatsScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminEventFeedbackStatsScreenInner = () => {
  const navigation = useCommonStack();
  const {data: stats, refetch, isLoading} = useEventFeedbackStatsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(AppPaths.eventFeedbackHelp({mode: 'admin'}));

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !stats) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <RowGroup>
          <DataFieldListItem
            inline={true}
            title={'Total Shadow Events on Sched'}
            description={stats?.totalShadowEvents}
          />
          <DataFieldListItem
            inline={true}
            title={'Completed Shadow Events'}
            description={stats?.completedShadowEvents}
          />
          <DataFieldListItem inline={true} title={'Feedback Received'} description={stats?.totalFeedbackReports} />
          <DataFieldListItem
            inline={true}
            title={'Unique Events with Feedback'}
            description={stats?.uniqueEventsWithFeedback}
          />
          {stats && (
            <DataFieldListItem
              inline={true}
              title={'Response Rate'}
              description={getEventFeedbackResponseRate(stats)}
            />
          )}
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
