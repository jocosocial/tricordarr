import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {ManagePerformersHelpTopicView} from '#src/Components/Views/Help/Common/ManagePerformersHelpTopicView';
import {OfficialPerformersHelpTopicView} from '#src/Components/Views/Help/Common/OfficialPerformersHelpTopicView';
import {SearchBarHelpTopicView} from '#src/Components/Views/Help/Common/SearchBarHelpTopicView';
import {ShadowPerformerProfilesHelpTopicView} from '#src/Components/Views/Help/Common/ShadowPerformerProfilesHelpTopicView';
import {ShareButtonHelpTopicView} from '#src/Components/Views/Help/Common/ShareButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const PerformerHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <OfficialPerformersHelpTopicView />
          <HelpTopicView title={'Shadow Performers'} icon={AppIcons.performer}>
            These are attendees just like you! They have something cool to share and are volunteering their vacation
            time to share it.
          </HelpTopicView>
        </HelpChapterTitleView>
        <ShadowPerformerProfilesHelpTopicView />
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Search'} icon={AppIcons.search}>
            Search for a performer by name. Official and Shadow performers are searched separately, so use the buttons
            at the top of the search screen to switch between them.
          </HelpTopicView>
          <SearchBarHelpTopicView />
          <HelpTopicView title={'Edit'} icon={AppIcons.edit}>
            Edit your own performer profile. Only shown on a profile you created. Once we sail this needs the Shadow
            Event Performer role.
          </HelpTopicView>
          <HelpTopicView title={'Delete'} icon={AppIcons.delete}>
            Delete your own performer profile. This also removes it from all of your events and can&apos;t be undone.
          </HelpTopicView>
          <ShareButtonHelpTopicView />
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Privileged Actions'}>
          <HelpTopicView title={'View Creator Profile'} icon={AppIcons.moderator}>
            Open the Twitarr user profile of the person who created this performer bio. This is only available for
            Shadow performers and only to moderators.
          </HelpTopicView>
          <HelpTopicView title={'Add Performer'} icon={AppIcons.twitarrteam}>
            Add a new performer profile. This should only be used for official cruise guests.
          </HelpTopicView>
          <HelpTopicView title={'Edit Performer'} icon={AppIcons.twitarrteam}>
            Edit the performer's profile, or delete it. Deleting also removes the performer from all of their events.
          </HelpTopicView>
          <HelpTopicView title={'Performer Profile'} icon={AppIcons.performer}>
            View your own performer profile. Shown on the Shadow list once you have one. With the Shadow Event Performer
            role you can also create one here without attaching it to an event. The TwitarrTeam can then link it to
            events.
          </HelpTopicView>
          <ManagePerformersHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
