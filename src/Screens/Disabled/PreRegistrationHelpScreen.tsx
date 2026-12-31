import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {FavoriteUsersHelpTopicView} from '#src/Components/Views/Help/Common/FavoriteUsersHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const PreRegistrationHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'Pre-Registration Mode'}>
          <HelpTopicView>
            Only limited user features are available in pre-registration mode. This is because there is no land-based
            moderation team. Plus the TwitarrTeam needs to finish packing. In the meantime, use the JoCo Cruise Discord
            and/or Facebook groups to connect with other guests or ask questions.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Available Actions'}>
          <HelpTopicView title={'Profile'} icon={AppIcons.profile}>
            Fill out a user profile that will be visible to other Twitarr users. This is where you can upload a photo of
            yourself or set preferred pronouns.
          </HelpTopicView>
          <FavoriteUsersHelpTopicView forPreRegistration={true} />
          <HelpTopicView title={'Events'} icon={AppIcons.events}>
            Follow official and shadow events in the schedule. This will add them to your in-app day planner and
            generate reminder notifications. You can also import favorites from a Sched.com account if you've done this
            over there already.
          </HelpTopicView>
          <HelpTopicView title={'LFGs'} icon={AppIcons.lfg}>
            Create your own Looking For Group events ahead of time. Nobody else can see or join them until we're all on
            board. Use Share to get a link you can hand out. Chat and participants become available once we're on board.
          </HelpTopicView>
          <HelpTopicView title={'Private Events'} icon={AppIcons.eventCreate}>
            Create your own private events to plan your schedule. They appear in your Day Planner. Inviting guests and
            chat become available once we're on board.
          </HelpTopicView>
          <HelpTopicView title={'Performers'} icon={AppIcons.performer}>
            Read the bios of the official and Shadow Cruise performers. If you are hosting a Shadow Cruise event you can
            optionally create a performer profile for yourself. This will be visible to other Twitarr users and will be
            attached to the event you're hosting. This is separate from your Twitarr user profile.
          </HelpTopicView>
          <HelpTopicView title={'Settings'} icon={AppIcons.settings}>
            There are a bunch of settings you can configure within the app. Use these to customize your experience.
          </HelpTopicView>
          <HelpTopicView title={'Help Manual'} icon={AppIcons.help}>
            Read help documentation about all the features in this app. You can also learn more about the client
            applications and how to contribute to the project.
          </HelpTopicView>
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
