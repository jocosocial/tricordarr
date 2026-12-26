import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

export const SeamailHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Seamail: It's like email, but at sea. Use them to send private messages to other users. The Seamail tab also
            lists chats for private events you are invited to and LFGs you have joined.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'}>
          <NavigationListItem
            title={'List (Default)'}
            description={'Browse and manage your joined chats, including Seamail, private events, and LFGs.'}
            icon={AppIcons.seamail}
            navPath={AppPaths.seamailListHelp()}
          />
          <NavigationListItem
            title={'Create'}
            description={'Create a new seamail conversation.'}
            icon={AppIcons.new}
            navPath={AppPaths.seamailCreateHelp()}
          />
          <NavigationListItem
            title={'Search'}
            description={'Search your joined chats by keyword.'}
            icon={AppIcons.search}
            navPath={AppPaths.seamailSearchHelp()}
          />
          <NavigationListItem
            title={'Chat'}
            description={'Send messages and interact in conversations.'}
            icon={AppIcons.chat}
            navPath={AppPaths.fezChatHelp()}
          />
          <NavigationListItem
            title={'Chat Details'}
            description={'View participants and conversation information.'}
            icon={AppIcons.details}
            navPath={AppPaths.fezChatDetailsHelp()}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
