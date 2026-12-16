import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const AdminHelpScreen = () => {
  const commonNavigation = useCommonStack();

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
            onPress={() => commonNavigation.push(CommonStackComponents.announcementHelpScreen)}
          />
          <DataFieldListItem
            title={'Event Feedback'}
            description={'Print room signs, review host reports, and download CSV.'}
            icon={AppIcons.feedback}
            onPress={() => commonNavigation.push(CommonStackComponents.eventFeedbackHelpScreen, {mode: 'admin'})}
          />
          <DataFieldListItem
            title={'Client Apps'}
            description={'The suggested client apps shown on the website and printed posters.'}
            icon={AppIcons.webview}
            onPress={() => commonNavigation.push(CommonStackComponents.adminClientAppsHelpScreen)}
          />
          <DataFieldListItem
            title={'Schedule Manager'}
            description={'Update the schedule from Sched or an ICS file, and read the update log.'}
            icon={AppIcons.schedImport}
            onPress={() => commonNavigation.push(CommonStackComponents.adminScheduleHelpScreen)}
          />
          <DataFieldListItem
            title={'Performers'}
            description={'Import performers in bulk and link them to their events.'}
            icon={AppIcons.performer}
            onPress={() => commonNavigation.push(CommonStackComponents.adminPerformersHelpScreen)}
          />
          <DataFieldListItem
            title={'Server Settings'}
            description={'Limits, notifications, Wi-Fi, and related server options.'}
            icon={AppIcons.settings}
            onPress={() => commonNavigation.push(CommonStackComponents.adminServerSettingsHelpScreen)}
          />
          <DataFieldListItem
            title={'Disabled Features'}
            description={'What users see when a feature is administratively disabled.'}
            icon={AppIcons.disabled}
            onPress={() => commonNavigation.push(CommonStackComponents.disabledHelpScreen)}
          />
          <DataFieldListItem
            title={'Registration Codes'}
            description={'Allocate Discord codes. Code lookup and recovery are in the drawer.'}
            icon={AppIcons.registrationCode}
            onPress={() => commonNavigation.push(CommonStackComponents.registrationCodeHelpScreen)}
          />
          <DataFieldListItem
            title={'Audit Log'}
            description={'Settings, role, and access level changes, and other server events.'}
            icon={AppIcons.logView}
            onPress={() => commonNavigation.push(CommonStackComponents.adminAuditLogHelpScreen)}
          />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
