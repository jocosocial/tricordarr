import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const FezChatDetailsHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The details screen shows information about the conversation, including the title, type, total number of
            posts, websocket connection status, and a list of all participants.
          </HelpTopicView>
          <HelpTopicView>
            If you own an Open seamail conversation, you can add participants from this screen, and swipe right on one
            to remove them. If you don't own it, swipe right on yourself to leave. Owners of LFGs and Private Events
            manage participants from the Participation screen.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Favorite All Users'} icon={AppIcons.favorite}>
            Add all participants in this conversation to your favorites list at once. This makes it easier to find and
            interact with these users later.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
