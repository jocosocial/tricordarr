import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for the Daily Reports list, a report, and the screens that edit one.
 */
export const AdminDailyReportsHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The daily report is what the Collaborator Lead sends to JoCo Cruise Operations for each day of the cruise.
            The server drafts it from what it can measure, then a TwitarrTeam member edits the text and marks it final.
          </HelpTopicView>
          <HelpTopicView title={'Reporting Period'}>
            Each report covers a period, usually the 24 hours ending at the daily cutoff time (5:00 PM unless an admin
            changed it in Server Settings). A report can be drafted for any period of up to 7 days.
          </HelpTopicView>
          <HelpTopicView title={'Draft and Final'}>
            A draft can be edited. A final report is locked until it is reopened. The list shows which each report is.
          </HelpTopicView>
          <HelpTopicView title={'Drafted and Written Sections'}>
            The server fills in Accounts, Content, Features, Moderation, Registration Codes and Flags, and Community
            Support. Uptime, Escalations, Help Desk, JoCo Cruise Action, Fun Stats, and Process Notes start empty for
            you to write. Community Support shows counts only.
          </HelpTopicView>
          <HelpTopicView title={'Appendices'}>
            The bottom of a report lists the moderator actions and the settings and administrative events from the
            period. They are measured when the report is drafted or regenerated.
          </HelpTopicView>
          <HelpTopicView title={'Editing a Section'}>
            Tap a section on a draft report to edit it. Each section saves on its own.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.new} label={'New Report'} />
          <HelpTopicView>
            Draft a new report. Leave Custom Reporting Period off for the default period, or turn it on to pick the
            start and end.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Share HTML'} icon={AppIcons.share}>
            Builds a standalone web page of the report that prints cleanly. Save it to a folder, share it, or copy it.
          </HelpTopicView>
          <HelpTopicView title={'Edit Title and Period'} icon={AppIcons.edit}>
            Change the report name or its reporting period. This does not redraft the report; use Regenerate to measure
            a changed period.
          </HelpTopicView>
          <HelpTopicView title={'Regenerate Drafted Sections'} icon={AppIcons.reload}>
            Measures the period again and rewrites the sections the server drafts. Anything you changed in those
            sections is replaced. Sections you write yourself are not touched.
          </HelpTopicView>
          <HelpTopicView title={'Mark Final'} icon={AppIcons.check}>
            Signs the report off and locks it.
          </HelpTopicView>
          <HelpTopicView title={'Reopen for Editing'} icon={AppIcons.edit}>
            Unlocks a final report so it can be changed.
          </HelpTopicView>
          <HelpTopicView title={'Delete'} icon={AppIcons.delete}>
            Removes a draft report from the list.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
