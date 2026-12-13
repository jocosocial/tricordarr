import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {MainDestinationScreens} from '#src/Navigation/Stacks/Main/MainDestinationScreens';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import type {MoreStackParamList} from '#src/Navigation/Stacks/More/MoreStackComponents';

const MoreStack = createStackNavigator<MoreStackParamList>();

/**
 * The stack inside the hidden More tab (Layout.md section 7.2): every drawer destination plus the common screens, so a
 * destination is a top-level place of its own on a tablet chrome. Opening a destination resets this stack to exactly
 * that screen (`useOpenMoreTarget`), so it has no Back button to Today and switching destinations does not grow the
 * stack.
 *
 * The initial route is only a fallback for a More tab opened with no destination, which nothing does.
 */
export const MoreStackNavigator = () => {
  const {screenOptions} = useStyles();
  const {getLeftMainHeaderButtons} = useDrawer();

  return (
    <MoreStack.Navigator
      initialRouteName={MainStackComponents.mainSettingsScreen}
      // A destination at the root of this stack has no back button, so it takes the header hamburger where the chrome
      // shows one; the rail chrome shows none (its hamburger is in the rail), which is all the More tab sees.
      screenOptions={({navigation, route}) => ({
        ...screenOptions,
        ...(navigation?.getState().routes[0]?.key === route.key ? {headerLeft: getLeftMainHeaderButtons} : undefined),
      })}>
      {MainDestinationScreens(MoreStack)}
      {CommonScreens(MoreStack)}
    </MoreStack.Navigator>
  );
};
