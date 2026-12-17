import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {DINING_DISCLAIMERS} from '#src/Libraries/Dining/Disclaimers';

/**
 * Help for the dining menus screens: what the feature is, where the menus come from, and the disclaimers.
 */
export const DiningHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Dining Menus shows the menus of the ship&rsquo;s restaurants and venues. Pick a venue, then a menu to read
            it.
          </HelpTopicView>
          <HelpTopicView>
            The menus come from Holland America Line&rsquo;s own service, not from the Twitarr server. They load over
            the ship&rsquo;s network when you are aboard and over the internet otherwise, and are saved on your device
            once opened.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Disclaimers'}>
          {DINING_DISCLAIMERS.map(disclaimer => (
            <HelpTopicView key={disclaimer}>{disclaimer}</HelpTopicView>
          ))}
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Network'} icon={AppIcons.networkShip}>
            Green means the menus are loading from the ship&rsquo;s network. Yellow, with a globe, means they are
            loading over the internet.
          </HelpTopicView>
          <HelpTopicView title={'Cruise Settings'} icon={AppIcons.settings}>
            Open Cruise Settings, where you choose the ship whose menus are shown.
          </HelpTopicView>
          <HelpTopicView title={'Save'} icon={AppIcons.save}>
            On a menu, save its file to a folder of your choice.
          </HelpTopicView>
          <HelpTopicView title={'Share'} icon={AppIcons.share}>
            On a menu, share its file with another app.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
