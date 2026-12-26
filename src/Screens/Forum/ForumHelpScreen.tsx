import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {AppPaths} from '#src/Libraries/AppPaths';

export const ForumHelpScreen = () => {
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
        <HelpChapterTitleView title={'Screens'}>
          <NavigationListItem
            title={'Categories (Default)'}
            description={'Browse forum categories and personal forums.'}
            icon={AppIcons.forum}
            navPath={AppPaths.forumCategoriesHelp()}
          />
          <NavigationListItem
            title={'Category'}
            description={'View threads in a category.'}
            icon={AppIcons.forumActive}
            navPath={AppPaths.forumCategoryHelp()}
          />
          <NavigationListItem
            title={'Thread'}
            description={'View and reply to posts in a thread.'}
            icon={AppIcons.post}
            navPath={AppPaths.forumThreadHelp()}
          />
          <NavigationListItem
            title={'Create Thread'}
            description={'Create a new forum thread.'}
            icon={AppIcons.new}
            navPath={AppPaths.forumThreadCreateHelp()}
          />
          <NavigationListItem
            title={'Thread Search'}
            description={'Search for forum threads by keyword.'}
            icon={AppIcons.search}
            navPath={AppPaths.forumThreadSearchHelp()}
          />
          <NavigationListItem
            title={'Post Search'}
            description={'Search for forum posts by keyword.'}
            icon={AppIcons.search}
            navPath={AppPaths.forumPostSearchHelp()}
          />
          <NavigationListItem
            title={'Mentions'}
            description={'Posts that @mention you, including Moderator and TwitarrTeam inboxes.'}
            icon={AppIcons.user}
            navPath={AppPaths.forumPostMentionHelp()}
          />
          <NavigationListItem
            title={'Keywords'}
            description={'Configure alert and mute keywords for notifications and filtering forum content.'}
            icon={AppIcons.alertword}
            navPath={AppPaths.keywordsHelp()}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
