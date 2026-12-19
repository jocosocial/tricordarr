import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

/**
 * Help for the Schedule Manager screens. The content is a placeholder until it is written.
 */
export const AdminScheduleHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Help for the Schedule Manager is coming soon. It will explain how to update the schedule from Sched or an
            ICS file, how to review the changes before applying them, and how to read the update log.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Manage Schedule'}>
          <HelpTopicView title={'Buttons Disabled While Another Runs'}>
            Fetch From Sched, Fetch From Sched via This Device, Upload Sched Export and Upload ICS each replace the
            schedule staged on the server. While one of them is running the others are disabled, so two cannot overwrite
            each other and the Verify screen shows the result of the one you started. Trigger Automatic Reload Job
            stages nothing, so it stays available.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
