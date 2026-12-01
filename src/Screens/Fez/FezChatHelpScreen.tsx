import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {CopyButtonHelpTopicView} from '#src/Components/Views/Help/Common/CopyButtonHelpTopicView';
import {DetailsButtonHelpTopicView} from '#src/Components/Views/Help/Common/DetailsButtonHelpTopicView';
import {EditButtonHelpTopicView} from '#src/Components/Views/Help/Common/EditButtonHelpTopicView';
import {FavoriteChatHelpTopicView} from '#src/Components/Views/Help/Common/FavoriteChatHelpTopicView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {MuteButtonHelpTopicView} from '#src/Components/Views/Help/Common/MuteButtonHelpTopicView';
import {PostAsCommunitySupportHelpTopicView} from '#src/Components/Views/Help/Common/PostAsCommunitySupportHelpTopicView';
import {PostAsModeratorHelpTopicView} from '#src/Components/Views/Help/Common/PostAsModeratorHelpTopicView';
import {PostAsTwitarrTeamHelpTopicView} from '#src/Components/Views/Help/Common/PostAsTwitarrTeamHelpTopicView';
import {ReloadButtonHelpTopicView} from '#src/Components/Views/Help/Common/ReloadButtonHelpTopicView';
import {ReportButtonHelpTopicView} from '#src/Components/Views/Help/Common/ReportButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const FezChatHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The chat screen is where you send and receive messages in a seamail conversation. Messages appear in
            chronological order, and you can scroll up to load older messages.
          </HelpTopicView>
          <HelpTopicView>
            You can send text, unicode emojis, and our custom emojis. LFG and private event chats can attach one photo
            per message. Seamail chats cannot include pictures.
          </HelpTopicView>
          <HelpTopicView title={'Insert'} icon={AppIcons.insert}>
            Open the insert menu to add emoji to your post. In LFG and private event chats you can also attach one
            photo. Press again to close the menu.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Post Actions'}>
          <HelpTopicView>Long-press on a message to access a menu of additional actions.</HelpTopicView>
          <HelpTopicView title={'React'} icon={AppIcons.react}>
            Choose React to add a reaction to another participant's message. Reactions appear as badges below the
            message. Tap a badge to add your own reaction to it, or to remove your reaction if you already reacted.
            Long-press a badge to see who reacted with what.
          </HelpTopicView>
          <CopyButtonHelpTopicView />
          <ReportButtonHelpTopicView />
          <HelpTopicView>Messages made in Open seamails can be reported to the moderation team.</HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'LFG'} icon={AppIcons.lfg}>
            Open the LFG details screen for this chat. If you opened the chat from that LFG, this takes you back there
            instead of opening a new copy. This button only appears for LFG chats.
          </HelpTopicView>
          <HelpTopicView title={'Event'} icon={AppIcons.personalEvent}>
            Open the private event details screen for this chat. If you opened the chat from that event, this takes you
            back there instead of opening a new copy. This button only appears for private event chats.
          </HelpTopicView>
          <HelpTopicView title={'Create Event'} icon={AppIcons.eventCreate}>
            Schedule a private event with the users in this seamail conversation. This button only appears for seamail
            conversations that have participants.
          </HelpTopicView>
          <ReloadButtonHelpTopicView />
          <DetailsButtonHelpTopicView />
          <EditButtonHelpTopicView />
          <FavoriteChatHelpTopicView />
          <MuteButtonHelpTopicView />
          <PostAsModeratorHelpTopicView />
          <PostAsTwitarrTeamHelpTopicView />
          <PostAsCommunitySupportHelpTopicView />
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
