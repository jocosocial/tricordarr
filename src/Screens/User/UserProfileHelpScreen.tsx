import React from 'react';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

export const UserProfileHelpScreen = () => {
  const openPath = useOpenPath();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            View information about your fellow passengers and learn how profile screens work throughout the app.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Screens'} noMargin={true}>
          <DataFieldListItem
            title={'Your Profile'}
            description={'Manage the profile information you share with other passengers.'}
            icon={AppIcons.profile}
            onPress={() => openPath(AppPaths.userProfileSelfHelp())}
          />
          <DataFieldListItem
            title={'Other Users'}
            description={'View another passenger profile and interact with them.'}
            icon={AppIcons.user}
            onPress={() => openPath(AppPaths.userProfilesHelp())}
          />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
