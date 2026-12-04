import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {PostAsCommunitySupportHelpTopicView} from '#src/Components/Views/Help/Common/PostAsCommunitySupportHelpTopicView';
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
            report, and talks it over in private.
          </HelpTopicView>
          <HelpTopicView title={'Reports'} icon={AppIcons.communitySupportReport}>
            Each report records who it is about, where and when it happened, and what the reporter wants done.
          </HelpTopicView>
          <HelpTopicView title={'Discussion'} icon={AppIcons.forum}>
            Starts or navigates to a Forum Thread about the report in the private Community Support forum category. On
            the Reports list, swipe a report that has a discussion to open it quickly.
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
        <HelpChapterTitleView title={'Floating Action Buttons'}>
          <HelpFABView icon={AppIcons.new} label={'New Report'} />
          <HelpTopicView>
            Press the "New Report" button in the lower right of the Reports list to file a report.
          </HelpTopicView>
          <HelpFABView icon={AppIcons.communitySupportReport} label={'Status'} />
          <HelpTopicView>
            Press the "Status" button in the lower right of a report to change its status. Choose a status, then choose
            whether to add a note. With a note, the status form opens with that status selected. Without one, the status
            changes right away. The change and any note are recorded in the timeline.
          </HelpTopicView>
          <HelpTopicView title={'New'} icon={AppIcons.communitySupportReport}>
            Filed, and nobody has looked at it yet.
          </HelpTopicView>
          <HelpTopicView title={'In Progress'} icon={AppIcons.communitySupportReport}>
            Someone on the team is working on it.
          </HelpTopicView>
          <HelpTopicView title={'Resolved'} icon={AppIcons.communitySupportReport}>
            Dealt with.
          </HelpTopicView>
          <HelpTopicView title={'Info Only'} icon={AppIcons.communitySupportReport}>
            Filed for the team's information only. The reporter did not ask for follow-up.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Filter'} icon={AppIcons.filter}>
            On the Reports list, choose which statuses to show. A filter is active if the menu icon is blue. Long press
            the filter menu button to clear all filters.
          </HelpTopicView>
          <PostAsCommunitySupportHelpTopicView />
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
