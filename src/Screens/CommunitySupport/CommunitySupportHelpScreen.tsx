import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {PostAsCommunitySupportHelpTopicView} from '#src/Components/Views/Help/Common/PostAsCommunitySupportHelpTopicView';
import {ReloadButtonHelpTopicView} from '#src/Components/Views/Help/Common/ReloadButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for Community Support: who can use it, the reports and log, the discussion thread, and the
 * shared mailbox.
 */
export const CommunitySupportHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Community Support is where the Community Support team writes up what attendees tell them, tracks each
            report, and talks it over in private. Only Community Support team members and TwitarrTeam can see it. Plain
            moderators cannot.
          </HelpTopicView>
          <HelpTopicView title={'Reports'} icon={AppIcons.communitySupportReport}>
            Each report records who it is about, where and when it happened, and what the reporter wants done. A report
            is New until someone starts on it, then In Progress, then Resolved. Info Only is for reports filed just so
            the team knows.
          </HelpTopicView>
          <HelpTopicView title={'Discussion'} icon={AppIcons.forum}>
            The Start Discussion button on a report opens a thread about it in the private Community Support forum
            category, with the full report as the first post. If a thread already exists the button reads Go to
            Discussion instead.
          </HelpTopicView>
          <HelpTopicView title={'Timeline and Log'}>
            Everything done to a report is recorded in its timeline, and the Log shows the same for every report.
            Entries cannot be changed or removed. Looking at a report is not recorded.
          </HelpTopicView>
          <HelpTopicView title={'Shared Mailbox'} icon={AppIcons.seamail}>
            Seamail to @CommunitySupport and forum mentions of @CommunitySupport are shared by the whole team. Use the
            CommunitySupport button at the top of the Seamail and Forum Mentions screens to switch to them.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.new} label={'New Report'} />
          <HelpTopicView>
            Press the "New Report" button in the lower right of the Reports list to file a report.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Filter'} icon={AppIcons.filter}>
            On the Reports list, choose which statuses to show. New and In Progress are shown to start with, and with
            none chosen every report is shown. A filter is active if the menu icon is blue. Long press the filter menu
            button to go back to open reports.
          </HelpTopicView>
          <ReloadButtonHelpTopicView />
          <HelpTopicView title={'Change Status'} icon={AppIcons.communitySupportReport}>
            In a report's menu, sets the report's status, with an optional note that is recorded in the timeline.
          </HelpTopicView>
          <PostAsCommunitySupportHelpTopicView />
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
