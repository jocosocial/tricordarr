import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const MapHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The deck map shows a visual representation of each deck on the ship. Use it to find your way around and
            locate rooms, venues, and other important locations.
          </HelpTopicView>
          <HelpTopicView>
            The map displays forward (front) and aft (back) as well as port (left) and starboard (right) indicators to
            help you orient yourself.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Deck Menu'} icon={AppIcons.decks}>
            Tap the deck menu button in the header to quickly switch between different decks. The current deck is
            highlighted in the menu. On a tablet with room, the decks are listed beside the map instead.
          </HelpTopicView>
          <HelpTopicView title={'Search'} icon={AppIcons.search}>
            Tap the search button to look up a venue or stateroom by name or number. Selecting a result jumps to the
            right deck and highlights it on the map. On a tablet with room, the search box is always above the list of
            decks.
          </HelpTopicView>
          <HelpTopicView>
            Opening the map from an event, photo, or report location jumps straight to that spot and highlights it, with
            an arrow at the port or starboard edge pointing to it.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
