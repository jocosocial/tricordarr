import React from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Help for the Audit Log screen.
 */
export const AdminAuditLogHelpScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <HelpTopicView>
            The audit log records administrative and system events, newest first: server settings and feature changes,
            roles granted or removed, access level changes, content the server quarantined on its own, and auth rate
            limit clears. Moderator actions and Community Support actions have their own logs.
          </HelpTopicView>
          <HelpTopicView title={'By: Server'}>
            An entry with no user under By was done by the server itself, such as quarantining content after enough
            reports. It also shows for an actor whose account no longer exists.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Filter'} icon={AppIcons.filter}>
            Show only one kind of event. Pick the selected event again, or long-press the filter button, to show all
            events.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
