import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

export const AdminHelpScreen = () => {
  const openPath = useOpenPath();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Server Admin is accessible to TwitarrTeam and above but many bits only available via the Admin user.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'} noMargin={true}>
          <DataFieldListItem
            title={'Announcements'}
            description={'Create, edit, and delete system-wide announcements.'}
            icon={AppIcons.announcement}
            onPress={() => openPath(AppPaths.announcementHelp())}
          />
          <DataFieldListItem
            title={'Event Feedback'}
            description={'Print room signs, review host reports, and download CSV.'}
            icon={AppIcons.feedback}
            onPress={() => openPath(AppPaths.eventFeedbackHelp({mode: 'admin'}))}
          />
          <DataFieldListItem
            title={'Client Apps'}
            description={'The suggested client apps shown on the website and printed posters.'}
            icon={AppIcons.webview}
            onPress={() => openPath(AppPaths.adminClientAppsHelp())}
          />
          <DataFieldListItem
            title={'Locations'}
            description={'The venues suggested for LFGs and used to filter the schedule, and syncing them with Sched.'}
            icon={AppIcons.map}
            onPress={() => openPath(AppPaths.adminLocationsHelp())}
          />
          <DataFieldListItem
            title={'Schedule Manager'}
            description={'Update the schedule from Sched or an ICS file, and read the update log.'}
            icon={AppIcons.schedImport}
            onPress={() => openPath(AppPaths.adminScheduleHelp())}
          />
          <DataFieldListItem
            title={'Performers'}
            description={'Import performers in bulk and link them to their events.'}
            icon={AppIcons.performer}
            onPress={() => openPath(AppPaths.adminPerformersHelp())}
          />
          <DataFieldListItem
            title={'Server Settings'}
            description={'Limits, notifications, Wi-Fi, and related server options.'}
            icon={AppIcons.settings}
            onPress={() => openPath(AppPaths.adminServerSettingsHelp())}
          />
          <DataFieldListItem
            title={'Disabled Features'}
            description={'What users see when a feature is administratively disabled.'}
            icon={AppIcons.disabled}
            onPress={() => openPath(AppPaths.disabledHelp())}
          />
          <DataFieldListItem
            title={'Registration Codes'}
            description={'Allocate Discord codes. Code lookup and recovery are in the drawer.'}
            icon={AppIcons.registrationCode}
            onPress={() => openPath(AppPaths.registrationCodeHelp())}
          />
          <DataFieldListItem
            title={'Audit Log'}
            description={'Settings, role, and access level changes, and other server events.'}
            icon={AppIcons.logView}
            onPress={() => openPath(AppPaths.adminAuditLogHelp())}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
