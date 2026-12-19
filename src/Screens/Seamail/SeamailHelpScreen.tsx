import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

export const SeamailHelpScreen = () => {
  const openPath = useOpenPath();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Seamail: It's like email, but at sea. Use them to send private messages to other users. The Seamail tab also
            lists chats for private events you are invited to and LFGs you have joined.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'} noMargin={true}>
          <DataFieldListItem
            title={'List (Default)'}
            description={'Browse and manage your joined chats, including Seamail, private events, and LFGs.'}
            icon={AppIcons.seamail}
            onPress={() => openPath(AppPaths.seamailListHelp())}
          />
          <DataFieldListItem
            title={'Create'}
            description={'Create a new seamail conversation.'}
            icon={AppIcons.new}
            onPress={() => openPath(AppPaths.seamailCreateHelp())}
          />
          <DataFieldListItem
            title={'Search'}
            description={'Search your joined chats by keyword.'}
            icon={AppIcons.search}
            onPress={() => openPath(AppPaths.seamailSearchHelp())}
          />
          <DataFieldListItem
            title={'Chat'}
            description={'Send messages and interact in conversations.'}
            icon={AppIcons.chat}
            onPress={() => openPath(AppPaths.fezChatHelp())}
          />
          <DataFieldListItem
            title={'Chat Details'}
            description={'View participants and conversation information.'}
            icon={AppIcons.details}
            onPress={() => openPath(AppPaths.fezChatDetailsHelp())}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
