import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {MainStackComponents, type MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {TodayScreen} from '#src/Screens/Main/TodayScreen';

export const MainStack = createStackNavigator<MainStackParamList>();

/**
 * Today's stack: the Today screen, and the common screens.
 */
export const MainStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <MainStack.Navigator
      initialRouteName={MainStackComponents.mainScreen}
      screenLayout={renderMaintenanceLayout}
      screenOptions={screenOptions}>
      <MainStack.Screen name={MainStackComponents.mainScreen} component={TodayScreen} options={{title: 'Today'}} />
      {CommonScreens(MainStack)}
    </MainStack.Navigator>
  );
};
