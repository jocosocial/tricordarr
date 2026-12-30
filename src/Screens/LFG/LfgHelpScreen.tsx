import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {FavoriteChatHelpTopicView} from '#src/Components/Views/Help/Common/FavoriteChatHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

export const LfgHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            LFGs are small(ish) community organized events. Use them to play a board game, go on an excursion, eat at a
            restaurant, or do any other group activity.
          </HelpTopicView>
          <HelpTopicView>
            If you're looking for something to do and want to meet some new people: check out the LFGs, find an activity
            that sounds fun, and join up.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Pre-Registration'}>
          <HelpTopicView>
            Before the cruise you can create, edit, and cancel your own LFGs, and list them under Owned. Nobody else can
            see or join them until we're all on board. Use Share to get a link you can hand out ahead of time. Finding,
            joining, chat, favorites, and reporting become available once we're on board.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Limitations'}>
          <HelpTopicView>
            LFGs are meant for small groups doing an activity together. All of the event rooms on the ship are for
            actual scheduled Events. JoCo Cruise does not provide logistical or technical support for LFGs.
          </HelpTopicView>
          <HelpTopicView>
            LFGs are not a reservation system of any sort. Luckily, LFGs have built-in chat, so you can come up with a
            backup plan with everyone and meet somewhere else/play a different game/eat at a different restaurant.
          </HelpTopicView>
          <HelpTopicView>
            People of all ages read Twitt-Arr and LFGs are a public forum like the rest of Twitt-Arr. Please use the
            usual discretion and keep the Code of Conduct in mind.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.chat} label={'Chat'} />
          <HelpTopicView title={'Chat'} icon={AppIcons.chat}>
            Open the chat for this LFG. It appears once you have joined or are on the waitlist, and shows how many posts
            are new.
          </HelpTopicView>
          <HelpTopicView title={'Moderator'} icon={AppIcons.moderator}>
            Moderators who haven't joined also get the Chat button, which shows this icon and no count of new posts.
          </HelpTopicView>
          <HelpTopicView title={'Muted'} icon={AppIcons.mute}>
            The Chat button shows this icon instead, with no count of new posts, when you have muted the chat.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <FavoriteChatHelpTopicView />
          <HelpTopicView title={'Overlapping'} icon={AppIcons.calendarMultiple}>
            See what else on your schedule overlaps with this LFG.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'}>
          <NavigationListItem
            title={'List (Default)'}
            description={'Browse and manage LFG events.'}
            icon={AppIcons.lfg}
            navPath={AppPaths.lfgListHelp()}
          />
          <NavigationListItem
            title={'Create'}
            description={'Create a new LFG event.'}
            icon={AppIcons.new}
            navPath={AppPaths.lfgCreateHelp()}
          />
          <NavigationListItem
            title={'Participation'}
            description={'Guidelines for managing LFG participants.'}
            icon={AppIcons.lfgJoined}
            navPath={AppPaths.lfgParticipationHelp()}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
