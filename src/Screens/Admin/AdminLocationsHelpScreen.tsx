import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for the Locations admin screens.
 */
export const AdminLocationsHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Locations are the venues that events and LFGs happen at. They are suggested when creating an LFG, private
            event or Quartermastarr item, and they filter the schedule by venue.
          </HelpTopicView>
          <HelpTopicView title={'Sched and Custom'}>
            Locations that came from Sched's venue list can't have their name or address changed, only be hidden. Custom
            locations were added here and can be edited freely.
          </HelpTopicView>
          <HelpTopicView title={'Hidden'} icon={AppIcons.hide}>
            The icon marks a hidden location, which is left out of suggestions and the schedule venue filter. Hide a
            Sched location rather than deleting it, because a deleted one comes back the next time Sched is loaded.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.map} label={'Locations'} />
          <HelpTopicView title={'New Location'} icon={AppIcons.new}>
            Adds a custom location.
          </HelpTopicView>
          <HelpTopicView title={'Sync with Sched'} icon={AppIcons.schedImport}>
            Gets Sched's venue list, shows what loading it would add, change and remove, then applies it. Custom
            locations and hidden locations are kept. Fetch it through this device when the server cannot reach
            sched.com, which needs the Sched API key and base URL in Cruise Settings, or have the server fetch it, which
            needs the server to have a Sched API key.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Cruise Settings'} icon={AppIcons.settings}>
            On the Sync with Sched screen, opens the settings where this device's Sched base URL and API key are entered
            for fetching through this device.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
