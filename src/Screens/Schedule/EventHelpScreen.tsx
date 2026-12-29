import type {RouteProp} from '@react-navigation/native';
import React from 'react';

import {HelpFABView} from '#src/Components/Buttons/FloatingActionButtons/HelpFABView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {DownloadButtonHelpTopicView} from '#src/Components/Views/Help/Common/DownloadButtonHelpTopicView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {ManagePerformersHelpTopicView} from '#src/Components/Views/Help/Common/ManagePerformersHelpTopicView';
import {NeedsPhotographerHelpTopicView} from '#src/Components/Views/Help/Common/NeedsPhotographerHelpTopicView';
import {OfficialPerformersHelpTopicView} from '#src/Components/Views/Help/Common/OfficialPerformersHelpTopicView';
import {OverlappingHelpTopicView} from '#src/Components/Views/Help/Common/OverlappingHelpTopicView';
import {PhotographingHelpTopicView} from '#src/Components/Views/Help/Common/PhotographingHelpTopicView';
import {ShadowPerformerProfilesHelpTopicView} from '#src/Components/Views/Help/Common/ShadowPerformerProfilesHelpTopicView';
import {ShareButtonHelpTopicView} from '#src/Components/Views/Help/Common/ShareButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';

type EventHelpScreenRouteProp = RouteProp<CommonStackParamList, 'EventHelpScreen'>;

interface EventHelpScreenProps {
  route: EventHelpScreenRouteProp;
}

export const EventHelpScreen = ({route}: EventHelpScreenProps) => {
  const mode = route.params?.mode ?? 'official';
  const isOfficial = mode === 'official';

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          {isOfficial ? (
            <HelpTopicView>
              Official Events are produced by the JoCo Cruise management and/or featured guests. These appear on the
              schedule posted online and throughout the ship.
            </HelpTopicView>
          ) : (
            <HelpTopicView>
              Shadow Events are approved by the JoCo Cruise management but conducted by cruise attendees. These appear
              on the schedule posted online and throughout the ship.
            </HelpTopicView>
          )}
          {isOfficial && <OfficialPerformersHelpTopicView />}
        </HelpChapterTitleView>
        {!isOfficial && <ShadowPerformerProfilesHelpTopicView />}
        {isOfficial && (
          <HelpChapterTitleView title={'Team Colors'}>
            <HelpTopicView>
              Red and Gold team events such as main shows and dining room sittings are displayed with team-specific
              colors within this app. They are still considered "Official Events".
            </HelpTopicView>
          </HelpChapterTitleView>
        )}
        <HelpChapterTitleView title={'Floating Action Button'}>
          <HelpFABView icon={AppIcons.events} label={'Event'} />
          <HelpTopicView>Open the screens that go with this event.</HelpTopicView>
          <HelpTopicView title={'Forum'} icon={AppIcons.forum}>
            Open the forum thread for this event to discuss it with other attendees. This option only appears if the
            event has a forum.
          </HelpTopicView>
          <OverlappingHelpTopicView />
          <HelpTopicView title={'Photostream'} icon={AppIcons.photostream}>
            View photos from the Photostream associated with this event.
          </HelpTopicView>
          {!isOfficial && (
            <HelpTopicView title={'Set Organizer'} icon={AppIcons.performer}>
              Create or edit a performer profile for yourself as the organizer of this Shadow Event. This can only be
              done before sailing (or contact the TwitarrTeam for assistance while on board). All profile content is
              subject to moderator review.
            </HelpTopicView>
          )}
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Location'} icon={AppIcons.map}>
            Tap Location to open the deck map. Long press Location for additional actions.
          </HelpTopicView>
          <HelpTopicView title={'Favorite/Follow'} icon={AppIcons.favorite}>
            Favoriting an event adds it to a list of all of your favorites. You can see all of your favorite events with
            a filter. You will receive a push notification reminder before any favorite event starts.
          </HelpTopicView>
          <ShareButtonHelpTopicView />
          <DownloadButtonHelpTopicView>
            Download this event as an ICS calendar file that you can import into your calendar app. Save it to a folder
            on your device, or share it with another app.
          </DownloadButtonHelpTopicView>
          <HelpTopicView title={'Open in Sched'} icon={AppIcons.schedOpen}>
            Tap to open this event in Sched.com in your browser. Long press to copy the Sched.com link to your
            clipboard.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Privileged Actions'}>
          <PhotographingHelpTopicView />
          <NeedsPhotographerHelpTopicView />
          <ManagePerformersHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
