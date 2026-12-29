import React from 'react';

import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';

export const SelectionHelpTopicView = () => {
  return (
    <HelpTopicView>
      You can long press on an item in the list to access bulk selection mode and perform certain actions on all
      selected items. The selection clears after an action, unless Deselect on Action is turned off in Appearance
      settings.
    </HelpTopicView>
  );
};
