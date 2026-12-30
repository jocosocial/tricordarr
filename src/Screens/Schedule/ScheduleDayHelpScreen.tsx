import React, {useContext} from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {NotSentHelpTopicView} from '#src/Components/Views/Help/Common/NotSentHelpTopicView';
import {OverlappingHelpTopicView} from '#src/Components/Views/Help/Common/OverlappingHelpTopicView';
import {ReloadButtonHelpTopicView} from '#src/Components/Views/Help/Common/ReloadButtonHelpTopicView';
import {ScheduleDayButtonHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleDayButtonHelpTopicView';
import {ScheduleImportHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleImportHelpTopicView';
import {ScheduleSettingsHelpTopicView} from '#src/Components/Views/Help/Common/ScheduleSettingsHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for the schedule.
 */
export const ScheduleDayHelpScreen = () => {
  // This screen can open in a narrow pane beside the schedule. What the menu there offers depends on the window.
  const windowFormFactor = useContext(FormFactorContext);

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'Navigation'}>
          <HelpTopicView title={'Filtering'} icon={AppIcons.filter}>
            You can filter events by using the filter menu icon at the top of the screen.
          </HelpTopicView>
          <HelpTopicView>
            If the icon is in blue a filter is applied. Long-press to clear any applied filters, or press once to open
            the menu and select/deselect the filter you wish to apply.
          </HelpTopicView>
          <HelpTopicView title={'Sources'}>
            The top section of the filter menu picks which lists contribute to the schedule: Events, Private Events, and
            any LFGs you've joined, own, or that are open to you. Selecting more than one adds them together, e.g.
            Private Events + Joined LFGs shows both.
          </HelpTopicView>
          <HelpTopicView>
            The sections below narrow a single source instead of adding to the list: Favorites, event type, age rating,
            and photographer status all narrow Events. Picking a narrowing filter automatically selects the source it
            applies to, and these combine with each other, e.g. Favorites + "Shadow Event" shows only favorited shadow
            events.
          </HelpTopicView>
          <HelpTopicView title={'Unread Private Events'} icon={AppIcons.seamail}>
            To find private events with new messages, go to Seamail and filter by Unread and Private Event.
          </HelpTopicView>
          <ScheduleDayButtonHelpTopicView />
          <NotSentHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.dayPlanner} label={'Day Planner'} />
          <HelpTopicView>
            Press the "Day Planner" button in the lower right to view your events in a calendar-style timeline view. The
            day you have selected is shared with the Day Planner, including when you go back.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <ReloadButtonHelpTopicView />
          {windowFormFactor.isTabletLayout && (
            <HelpTopicView title={'Rooms'} icon={AppIcons.rooms}>
              Shows a day's events by room, with the hours across the top. Swipe sideways to see other times. The
              filters you picked for events apply here too, but LFGs and Private Events are not shown.
            </HelpTopicView>
          )}
          <ScheduleImportHelpTopicView />
          <ScheduleSettingsHelpTopicView />
          <HelpButtonHelpTopicView />
          <HelpTopicView title={'Favorite/Follow'} icon={AppIcons.favorite}>
            Favoriting an event adds it to a list of all of your favorites. Press the icon on an event in the schedule
            or press the icon at the top of the event details screen. You can see all of your favorite events with a
            filter or with the floating action button. You will receive a push notification before any favorite event
            starts.
          </HelpTopicView>
          <HelpTopicView title={'Forums'} icon={AppIcons.forum}>
            All events are given a corresponding forum. You can use that to discuss the event by tapping the forum
            button in the Menu.
          </HelpTopicView>
          <OverlappingHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'LFG Integration'}>
          <HelpTopicView>
            There are optional settings to enable showing LFGs you've joined or that are open to you in the schedule.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
