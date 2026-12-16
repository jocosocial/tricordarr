import React, {useEffect} from 'react';
import {Divider, Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ScheduleLogListItem} from '#src/Components/Lists/Items/Admin/ScheduleLogListItem';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleLogQuery} from '#src/Queries/Admin/ScheduleQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * The schedule update log: every automatic and manual update, newest first. Tap an entry to see what it changed.
 */
export const AdminScheduleLogListScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleLogListScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleLogListScreenInner = () => {
  const navigation = useCommonStack();
  const {data: logs, refetch, isLoading} = useScheduleLogQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminScheduleHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !logs) {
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
        {!logs?.length && (
          <PaddedContentView padTop={true}>
            <Text>No schedule updates have been logged yet.</Text>
          </PaddedContentView>
        )}
        {logs?.map((entry, index) => (
          <React.Fragment key={entry.entryID}>
            {index > 0 && <Divider bold={true} />}
            <ScheduleLogListItem entry={entry} />
          </React.Fragment>
        ))}
      </ScrollingContentView>
    </AppView>
  );
};
