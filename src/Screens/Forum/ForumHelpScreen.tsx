import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

export const ForumHelpScreen = () => {
  const openPath = useOpenPath();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            Forums are a place to have discussions with other users. Forums are organized into Categories which contain
            Threads. Each Thread contains Posts from users. Categories can be general topics like announcements, memes,
            or activities, or Personal categories that relate specifically to you like favorites or your own posts.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'} noMargin={true}>
          <DataFieldListItem
            title={'Categories (Default)'}
            description={'Browse forum categories and personal forums.'}
            icon={AppIcons.forum}
            onPress={() => openPath(AppPaths.forumCategoriesHelp())}
          />
          <DataFieldListItem
            title={'Category'}
            description={'View threads in a category.'}
            icon={AppIcons.forumActive}
            onPress={() => openPath(AppPaths.forumCategoryHelp())}
          />
          <DataFieldListItem
            title={'Thread'}
            description={'View and reply to posts in a thread.'}
            icon={AppIcons.post}
            onPress={() => openPath(AppPaths.forumThreadHelp())}
          />
          <DataFieldListItem
            title={'Create Thread'}
            description={'Create a new forum thread.'}
            icon={AppIcons.new}
            onPress={() => openPath(AppPaths.forumThreadCreateHelp())}
          />
          <DataFieldListItem
            title={'Thread Search'}
            description={'Search for forum threads by keyword.'}
            icon={AppIcons.search}
            onPress={() => openPath(AppPaths.forumThreadSearchHelp())}
          />
          <DataFieldListItem
            title={'Post Search'}
            description={'Search for forum posts by keyword.'}
            icon={AppIcons.search}
            onPress={() => openPath(AppPaths.forumPostSearchHelp())}
          />
          <DataFieldListItem
            title={'Mentions'}
            description={'Posts that @mention you, including Moderator and TwitarrTeam inboxes.'}
            icon={AppIcons.user}
            onPress={() => openPath(AppPaths.forumPostMentionHelp())}
          />
          <DataFieldListItem
            title={'Keywords'}
            description={'Configure alert and mute keywords for notifications and filtering forum content.'}
            icon={AppIcons.alertword}
            onPress={() => openPath(AppPaths.keywordsHelp())}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
