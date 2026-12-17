import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ExpandButtonHelpTopicView} from '#src/Components/Views/Help/Common/ExpandButtonHelpTopicView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {NotSentHelpTopicView} from '#src/Components/Views/Help/Common/NotSentHelpTopicView';
import {ReloadButtonHelpTopicView} from '#src/Components/Views/Help/Common/ReloadButtonHelpTopicView';
import {ScheduleDayButtonHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleDayButtonHelpTopicView';
import {ScheduleImportHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleImportHelpTopicView';
import {ScheduleSettingsHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleSettingsHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const ScheduleDayPlannerHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The Day Planner shows your events in a calendar-style view. This includes favorited events, private events,
            and joined LFGs. Once you've picked your events, this is your main screen for keeping track of your days
            onboard.
          </HelpTopicView>
          <NotSentHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Navigation'}>
          <ScheduleDayButtonHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.new} label={'New'} />
          <HelpTopicView>
            Press the "New" button in the lower right to choose what to create for the currently selected day. In
            pre-registration mode, the Day Planner shows only the LFGs and private events you created.
          </HelpTopicView>
          <HelpTopicView title={'Private Event'} icon={AppIcons.eventCreate}>
            Create a new private event on the selected day.
          </HelpTopicView>
          <HelpTopicView title={'LFG'} icon={AppIcons.lfgCreate}>
            Create a new Looking For Group event on the selected day.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <ExpandButtonHelpTopicView />
          <ReloadButtonHelpTopicView />
          <ScheduleImportHelpTopicView />
          <ScheduleSettingsHelpTopicView />
          <HelpTopicView title={'Subscribe'} icon={AppIcons.calendarSync}>
            Subscribe your phone's calendar app to your Day Planner so your events, LFGs and private events appear there
            and stay up to date. Your calendar app will ask for your Twitarr username and password.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
