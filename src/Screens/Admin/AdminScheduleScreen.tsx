import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * Schedule Manager hub: where to update the schedule and read the update log. Help is the header button.
 */
export const AdminScheduleScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleScreenInner = () => {
  const navigation = useCommonStack();
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.adminScheduleHelpScreen);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ListSection>
          <NavigationListItem
            title={'Manage Schedule'}
            description={'Stage a schedule from Sched or an ICS file, verify the changes, and apply them.'}
            navComponent={CommonStackComponents.adminScheduleManageScreen}
          />
          <NavigationListItem
            title={'Update Log'}
            description={'Every automatic and manual schedule update, and what each one changed.'}
            navComponent={CommonStackComponents.adminScheduleLogListScreen}
          />
        </ListSection>
      </ScrollingContentView>
    </AppView>
  );
};
