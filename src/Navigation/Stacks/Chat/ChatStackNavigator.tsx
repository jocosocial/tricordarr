import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {createSplitStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

// Beware: https://github.com/react-navigation/react-navigation/issues/10802
const ChatStack = createSplitStackNavigator<ChatStackParamList>();

/** What the right pane says while no chat is open (a tablet with room for two panes). */
const EMPTY_PANE = {
  icon: AppIcons.seamail,
  title: 'No seamail selected',
  text: 'Choose one from the list, or start a new one.',
};

export const ChatStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <ChatStack.Navigator
      initialRouteName={CommonStackComponents.seamailListScreen}
      screenLayout={renderMaintenanceLayout}
      screenOptions={screenOptions}
      emptyPane={EMPTY_PANE}>
      {CommonScreens(ChatStack)}
    </ChatStack.Navigator>
  );
};
