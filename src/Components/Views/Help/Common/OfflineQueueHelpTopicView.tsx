import React from 'react';

import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

interface OfflineQueueHelpTopicViewProps {
  /** What the screen creates, as it reads mid-sentence: 'event', 'LFG', 'Seamail'. */
  noun: string;
  /** Extra sentences for this kind of content, such as where a queued one shows up. */
  children?: string;
}

/**
 * Explains what happens when something is created while Twitarr cannot be reached: queue it, draft it, and
 * where to find it afterwards.
 */
export const OfflineQueueHelpTopicView = ({noun, children}: OfflineQueueHelpTopicViewProps) => {
  return (
    <HelpTopicView title={'Offline'}>
      If Twitarr can't be reached when you create {noun === 'event' || noun === 'LFG' ? 'an' : 'a'} {noun}, it has NOT
      been created and you are asked what to do with it. Queue to Send keeps it on this device and sends it
      automatically once the server is back. Save as Draft keeps it without sending until you send it yourself. Both are
      listed under Drafts & Pending in Settings, where swiping an item left or right lets you send it now, edit it or
      discard it.{children ? ` ${children}` : ''} Signing out discards anything not sent. This can be turned off with
      the Queue When Offline switch in the Query Client settings (the gear icon on Drafts & Pending). Turning it off
      discards anything waiting to be sent, but keeps drafts.
    </HelpTopicView>
  );
};
