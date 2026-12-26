import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useRegCodeStatsQuery} from '#src/Queries/Admin/RegCodeQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * Registration-code usage counts. Opened from the Registration Codes header Stats button.
 */
export const RegCodeStatsScreen = () => {
  const {hasAccountManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasAccountManager || hasTwitarrTeam}>
        <RegCodeStatsScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const RegCodeStatsScreenInner = () => {
  const navigation = useCommonStack();
  const {data: stats, refetch, isLoading} = useRegCodeStatsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(AppPaths.registrationCodeHelp());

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
          <DataFieldListItem title={'Allocated'} description={stats?.allocatedCodes} inline={true} />
          <DataFieldListItem title={'Used'} description={stats?.usedCodes} inline={true} />
          <DataFieldListItem title={'Unused'} description={stats?.unusedCodes} inline={true} />
          <DataFieldListItem title={'Discord Allocated'} description={stats?.allocatedDiscordCodes} inline={true} />
          <DataFieldListItem title={'Discord Assigned'} description={stats?.assignedDiscordCodes} inline={true} />
          <DataFieldListItem title={'Discord Used'} description={stats?.usedDiscordCodes} inline={true} />
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
