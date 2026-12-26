import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

export const AdminHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Server Admin is accessible to TwitarrTeam and above but many bits only available via the Admin user.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'}>
          <NavigationListItem
            title={'Announcements'}
            description={'Create, edit, and delete system-wide announcements.'}
            icon={AppIcons.announcement}
            navPath={AppPaths.announcementHelp()}
          />
          <NavigationListItem
            title={'Event Feedback'}
            description={'Print room signs, review host reports, and download CSV.'}
            icon={AppIcons.feedback}
            navPath={AppPaths.eventFeedbackHelp({mode: 'admin'})}
          />
          <NavigationListItem
            title={'Client Apps'}
            description={'The suggested client apps shown on the website and printed posters.'}
            icon={AppIcons.webview}
            navPath={AppPaths.adminClientAppsHelp()}
          />
          <NavigationListItem
            title={'Locations'}
            description={'The venues suggested for LFGs and used to filter the schedule, and syncing them with Sched.'}
            icon={AppIcons.map}
            navPath={AppPaths.adminLocationsHelp()}
          />
          <NavigationListItem
            title={'Schedule Manager'}
            description={'Update the schedule from Sched or an ICS file, and read the update log.'}
            icon={AppIcons.schedImport}
            navPath={AppPaths.adminScheduleHelp()}
          />
          <NavigationListItem
            title={'Performers'}
            description={'Import performers in bulk and link them to their events.'}
            icon={AppIcons.performer}
            navPath={AppPaths.adminPerformersHelp()}
          />
          <NavigationListItem
            title={'Server Settings'}
            description={'Limits, notifications, Wi-Fi, and related server options.'}
            icon={AppIcons.settings}
            navPath={AppPaths.adminServerSettingsHelp()}
          />
          <NavigationListItem
            title={'Disabled Features'}
            description={'What users see when a feature is administratively disabled.'}
            icon={AppIcons.disabled}
            navPath={AppPaths.disabledHelp()}
          />
          <NavigationListItem
            title={'Registration Codes'}
            description={'Allocate Discord codes. Code lookup and recovery are in the drawer.'}
            icon={AppIcons.registrationCode}
            navPath={AppPaths.registrationCodeHelp()}
          />
          <NavigationListItem
            title={'Audit Log'}
            description={'Settings, role, and access level changes, and other server events.'}
            icon={AppIcons.logView}
            navPath={AppPaths.adminAuditLogHelp()}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
