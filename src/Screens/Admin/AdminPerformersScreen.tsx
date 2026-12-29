import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * Hub for managing performers as TwitarrTeam: adding one, importing a list, linking them to events from a
 * spreadsheet, and the website pages that have no native screen.
 */
export const AdminPerformersScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.performers}>
          <AdminPerformersScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminPerformersScreenInner = () => {
  const navigation = useCommonStack();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminPerformersHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <RowGroup>
          <NavigationListItem
            title={'Add Performer'}
            description={'Add one official performer by hand. To edit or delete one, open their page.'}
            navPath={AppPaths.adminPerformerCreate()}
          />
          <NavigationListItem
            title={'Bulk Import'}
            description={'Import official performers from Sched or a JSON file, review the changes, and apply them.'}
            navPath={AppPaths.adminPerformerBulk()}
          />
          <NavigationListItem
            title={'Link Spreadsheet'}
            description={'Link official performers to their events from the Full Schedule spreadsheet.'}
            navPath={AppPaths.adminPerformerLink()}
          />
          <NavigationListItem
            title={'More on the Website'}
            description={'Import from the JoCo Cruise guest pages, and delete several performers at once.'}
            navPath={AppPaths.siteUI({resource: 'performer/root', admin: true})}
          />
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
