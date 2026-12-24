import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

export const TimeZoneHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            JoCo Cruise occasionally makes time zone changes during the week. Be careful when scheduling events that you
            take note of the expected time zone.
          </HelpTopicView>
          <HelpTopicView title={'Boat Time'}>
            This should match clocks on the boat. But the Captain sets boat time, so if they don't match, boat clocks
            are right and Twitarr is wrong.
          </HelpTopicView>
          <HelpTopicView title={'Device Time'}>
            Device time is the current time on the device you're holding in your hand.
          </HelpTopicView>
          <HelpTopicView title={'Device Clock Warning'}>
            If the clock on your device is off by more than a few minutes, a Device Clock Warning appears and says by
            how much. This is a different problem from the time zone: setting the wrong time by hand instead of the time
            zone is the usual cause. Twitarr shows ship time anyway, so schedules, "now" markers and new events are
            right, but you should still fix Date & Time in your device settings. The Device Clock line under Server Time
            Information shows the measured difference.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Troubleshooting'}>
          <HelpTopicView>
            If the Boat Time and Device Time are different, you should change the time zone on your device until they
            match. This should be in your settings somewhere. If you can't find it, ask a tech nerd. There's probably
            one nearby.
          </HelpTopicView>
          <HelpTopicView>
            After you change your device's time zone the Time Zone Warning clears within a minute. You do not need to
            restart the app.
          </HelpTopicView>
          <HelpTopicView>
            If the Boat Time and Device Time are different, a Time Zone Warning banner appears on Event, LFG, and
            Personal Event view, create, and edit screens. A Device Clock Warning appears in the same places. Tap either
            for more details. They do not appear on Help, Settings, search, or participation screens.
          </HelpTopicView>
          <HelpTopicView>You can also disable all timezone warnings in the Time settings.</HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
