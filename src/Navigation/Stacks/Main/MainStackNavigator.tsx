import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {MainDestinationScreens} from '#src/Navigation/Stacks/Main/MainDestinationScreens';
import {MainStackComponents, type MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {TodayScreen} from '#src/Screens/Main/TodayScreen';

export const MainStack = createStackNavigator<MainStackParamList>();

/**
 * Today's stack: the Today screen, the drawer destination screens (shared with the destination tabs' stacks) and the common
 * screens.
 */
export const MainStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <MainStack.Navigator initialRouteName={MainStackComponents.mainScreen} screenOptions={screenOptions}>
      <MainStack.Screen name={MainStackComponents.mainScreen} component={TodayScreen} options={{title: 'Today'}} />
      {MainDestinationScreens(MainStack)}
      {CommonScreens(MainStack)}
    </MainStack.Navigator>
  );
};
