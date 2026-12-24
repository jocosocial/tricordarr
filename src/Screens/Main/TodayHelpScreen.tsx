import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {DailyThemeHelpTopicView} from '#src/Components/Views/Help/Common/DailyThemeHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const TodayHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The Today screen is your main landing page when you open the app. It provides an overview of important
            information and quick access to key features.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Content'}>
          <HelpTopicView title={'Timezone Warning'}>
            If your device's timezone doesn't match the cruise timezone, you'll see a warning at the top of the screen.
            This helps ensure you don't miss events due to timezone confusion.
          </HelpTopicView>
          <HelpTopicView title={'Announcements'}>
            Important announcements from THO and the TwitarrTeam appear prominently on the Today screen. These may
            include schedule changes, important reminders, or other critical information.
          </HelpTopicView>
          <HelpTopicView title={'Hiding Cards'} icon={AppIcons.dismissCard}>
            Most cards on the Today screen have an X in the upper right. Tap it to hide the card. The daily theme can be
            hidden for just today. The date and picture at the top have no X; hide them from Settings, under Today
            Settings, where you can also turn any hidden card back on.
          </HelpTopicView>
          <DailyThemeHelpTopicView />
          <HelpTopicView title={'Planner'}>
            The Planner card shows a few hours of your own day: your events, private events, and joined LFGs. The red
            line marks the current time, and the window slides forward as the day goes on. Tap the card to open the full
            Day Planner. It appears once you are logged in and registration is open.
          </HelpTopicView>
          <HelpTopicView title={'App Updates'}>
            If there's a new version of the app available, you'll see a notification at the bottom of the Today screen
            with information about the update.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Notifications'} icon={AppIcons.notificationShow}>
            If you're logged in, you'll see a notifications icon in the top right. Tap it to view your notifications and
            alerts. If the background notification worker is enabled, the menu also has an entry showing its current
            connection status (Connected, Warning, or Error) with a colored dot. Tap it for details and settings.
          </HelpTopicView>
          <HelpTopicView title={'Account Menu'} icon={AppIcons.user}>
            The account menu in the top right corner provides quick access to your profile, account settings, and help
            resources.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Pre-Registration Mode'}>
          <HelpTopicView>
            Before the cruise starts, the Today screen will show pre-registration information and features that are
            available before sailing begins.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
