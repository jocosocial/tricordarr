import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';

// Beware: https://github.com/react-navigation/react-navigation/issues/10802
const ChatStack = createStackNavigator<ChatStackParamList>();

export const ChatStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <ChatStack.Navigator initialRouteName={CommonStackComponents.seamailListScreen} screenOptions={screenOptions}>
      {CommonScreens(ChatStack)}
    </ChatStack.Navigator>
  );
};
