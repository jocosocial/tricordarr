import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListItem} from '#src/Components/Lists/ListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {
  buildEventFeedbackCsv,
  EVENT_FEEDBACK_CSV_BASENAME,
  EVENT_FEEDBACK_CSV_MIME,
} from '#src/Libraries/Admin/EventFeedbackCsv';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventFeedbackDownloadMutation} from '#src/Queries/Admin/EventFeedbackMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

/**
 * Shadow Event Feedback admin hub, matching Swiftarr's `/admin/eventfeedback`.
 */
export const AdminEventFeedbackScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.eventFeedback} onlyWhenOffForAll={true}>
          <AdminEventFeedbackScreenInner />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminEventFeedbackScreenInner = () => {
  const navigation = useCommonStack();
  const downloadMutation = useEventFeedbackDownloadMutation();
  const {openDownloadSheet} = useDownloadSheet();
  const getNavButtons = useAdminHeaderButtons(AppPaths.eventFeedbackHelp({mode: 'admin'}));

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Fetches all reports, builds a CSV, and presents the download sheet.
   */
  const handleDownload = () => {
    downloadMutation.mutate(undefined, {
      onSuccess: reports => {
        openDownloadSheet({
          title: 'Download CSV',
          baseName: EVENT_FEEDBACK_CSV_BASENAME,
          mimeType: EVENT_FEEDBACK_CSV_MIME,
          contents: buildEventFeedbackCsv(reports),
        });
      },
    });
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ListSection>
          <ListSubheader>Admin Actions</ListSubheader>
          <NavigationListItem
            title={'Print Room Signs'}
            description={'Print a sign for each room where shadow events will be held.'}
            navPath={AppPaths.siteUI({resource: 'eventfeedback', id: 'roomposters', admin: true})}
          />
          <NavigationListItem
            title={'View Feedback Responses'}
            description={'View reports from shadow event hosts.'}
            navPath={AppPaths.adminEventFeedbackReports()}
          />
          <NavigationListItem
            title={'Feedback Table'}
            description={'View reports on a single page, as a table.'}
            navPath={AppPaths.siteUI({resource: 'eventfeedback', id: 'reports', action: 'table', admin: true})}
          />
          <ListItem
            title={'Download'}
            description={downloadMutation.isPending ? 'Preparing CSV…' : 'Download all the reports as a CSV file.'}
            onPress={handleDownload}
            disabled={downloadMutation.isPending}
          />
        </ListSection>
      </ScrollingContentView>
    </AppView>
  );
};
