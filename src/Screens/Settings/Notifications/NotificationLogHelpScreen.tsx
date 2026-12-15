import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for NotificationLogScreen. Split out from LoggingHelpScreen into its own Common Stack
 * screen since NotificationLogScreen itself now lives in the Common Stack (reachable from
 * Settings or the notification bell menu on any tab) rather than only from Settings.
 */
export const NotificationLogHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            View a record of every event this device received on the notification socket from the Twitarr server,
            including ones that did not produce a push notification because a category was disabled or notifications
            were muted.
          </HelpTopicView>
          <HelpTopicView>
            Entries are kept on this device for 7 days or the most recent 1000 events, whichever comes first.
          </HelpTopicView>
          <HelpTopicView>
            The list also includes the server's own log of what it sent you, including events from before you installed
            the app or while it was closed. It keeps loading older entries as you scroll.
          </HelpTopicView>
          <HelpTopicView title={'Missed by this device'} icon={AppIcons.notificationMissed}>
            The server logged this event while this device was recording, but the device never received it, for example
            because the app was offline. Events from before this device started recording, or before you cleared the
            log, are not marked.
          </HelpTopicView>
          <HelpTopicView title={'Not on server'} icon={AppIcons.notificationNotOnServer}>
            This device received the event, but the server's log has no record of it. This should not normally happen.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Search'} icon={AppIcons.search}>
            Filters entries by their info text, type, or content ID. Press the search icon or submit to apply.
          </HelpTopicView>
          <HelpTopicView title={'Filter'} icon={AppIcons.filter}>
            Narrow the list by notification type, time range, or whether events were missed or not on the server. Tap a
            selected option again, or long press the icon, to clear it.
          </HelpTopicView>
          <HelpTopicView title={'Save'} icon={AppIcons.save}>
            Saves or shares the currently visible (filtered) entries.
          </HelpTopicView>
          <HelpTopicView title={'Clear'} icon={AppIcons.delete}>
            Deletes the notification log on this device. The server's log is not affected.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
