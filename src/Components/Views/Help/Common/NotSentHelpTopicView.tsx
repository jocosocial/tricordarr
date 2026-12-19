import React from 'react';

import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

/**
 * Explains the "Not Sent" marker on a private event that is still waiting on this device.
 */
export const NotSentHelpTopicView = () => {
  return (
    <HelpTopicView title={'Not Sent'}>
      A private event with a dashed yellow outline and a "Not Sent" badge was made while Twitarr could not be reached.
      It exists only on this device: nobody else can see it yet. It is sent automatically once the server is back. Tap
      it to open Drafts & Pending in Settings, where swiping it left or right lets you send it now, change it or discard
      it.
    </HelpTopicView>
  );
};
