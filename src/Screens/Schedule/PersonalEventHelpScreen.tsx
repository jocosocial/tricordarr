import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {EventLocationHelpChapterView} from '#src/Components/Views/Help/Common/EventLocationHelpChapterView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {OverlappingHelpTopicView} from '#src/Components/Views/Help/Common/OverlappingHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

export const PersonalEventHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'} />
        <HelpTopicView>
          Personal/Private Events are private calendar entries created by you within the Twitarr system for you and your
          friends. Useful for a single-app schedule for your day or making reminders for yourself.
        </HelpTopicView>
        <HelpTopicView>
          You can add guests when creating a private event. This automatically creates a Seamail chat. If the event
          already has guests, you can add or remove users later.
        </HelpTopicView>
        <HelpTopicView title={'Adding Guests Later'} icon={AppIcons.group}>
          If you created an event without guests, you can still add some by editing it. Adding guests or making the
          event unlisted turns it into a private event with guests. This can't be undone: it can no longer be deleted,
          only cancelled.
        </HelpTopicView>
        <HelpTopicView title={'Pre-Registration'} icon={AppIcons.preregistration}>
          Before the cruise you can create, edit, cancel, and delete your own private events. Nobody else can see them
          yet, and guests, chat, and reporting become available once we're all on board.
        </HelpTopicView>
        <HelpTopicView title={'Visibility'} icon={AppIcons.hide}>
          You can make a private event unlisted, which allows anyone with a link to view and join the event. By default
          only the people you add can view the event.
        </HelpTopicView>
        <HelpTopicView title={'Offline'}>
          If Twitarr can't be reached when you save a new event, the event has NOT been created and you are asked what
          to do with it. Queue to Send keeps it on this device and sends it automatically once the server is back. Save
          as Draft keeps it without sending until you send it yourself. Both are listed under Drafts & Pending in
          Settings, where swiping an item left or right lets you send it now, edit it or discard it. A queued event
          shows on your schedule marked "Not Sent". Signing out discards anything not sent. This can be turned off with
          the Queue When Offline switch on the Drafts & Pending screen. Turning it off discards anything waiting to be
          sent, but keeps drafts.
        </HelpTopicView>
        <EventLocationHelpChapterView />
        <HelpChapterTitleView title={'Actions'} />
        <OverlappingHelpTopicView />
        <HelpTopicView title={'Edit'} icon={AppIcons.edit}>
          Edit the details of this private event. This option only appears if you are the owner of the event.
        </HelpTopicView>
        <HelpTopicView title={'Delete'} icon={AppIcons.delete}>
          Delete this private event. This option only appears if you are the owner and the event has no guests.
        </HelpTopicView>
        <HelpTopicView title={'Cancel'} icon={AppIcons.cancel}>
          Cancel this private event. This option only appears if you are the owner and the event has guests.
        </HelpTopicView>
        <HelpTopicView title={'Leave'} icon={AppIcons.leave}>
          Leave this private event. This option only appears if you were invited and are not the owner, and appears on
          the event screen rather than the actions menu. After leaving, you return to the previous screen.
        </HelpTopicView>
        <HelpTopicView title={'Share'} icon={AppIcons.share}>
          Share a link to this private event. Anyone you send it to can open it, but only an Unlisted event lets a
          non-participant actually view and join it.
        </HelpTopicView>
        <HelpTopicView title={'Report'} icon={AppIcons.report}>
          Report this private event to the moderation team if it violates the Code of Conduct.
        </HelpTopicView>
        <HelpTopicView title={'Chat'} icon={AppIcons.chat}>
          Open the Seamail chat for this private event. This option only appears for events with guests where you are a
          participant, and appears in the header rather than the actions menu.
        </HelpTopicView>
        <HelpButtonHelpTopicView />
      </ScrollingContentView>
    </AppView>
  );
};
