import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {MainDestinationScreens} from '#src/Navigation/Stacks/Main/MainDestinationScreens';
import {MainStackComponents, type MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';

const MoreStack = createStackNavigator<MainStackParamList>();

/**
 * The stack inside the hidden More tab (Layout.md 7.4): every drawer destination plus the shared common screens, so
 * the rail can open a destination with real active state and back behavior. It carries the same screens as the Main
 * stack minus Today. Opening a destination resets this stack to that screen (see openMoreDestination), so switching
 * between destinations does not grow it.
 *
 * The initial route is only a fallback for a More tab opened with no destination, which the rail never does.
 */
export const MoreStackNavigator = () => {
  const {screenOptions} = useStyles();
  const {getLeftMainHeaderButtons} = useDrawer();

  return (
    <MoreStack.Navigator
      initialRouteName={MainStackComponents.mainSettingsScreen}
      // A destination at the root of this stack has no back button, so it takes the hamburger where the chrome shows
      // one in the header (compact, if the More tab is still focused after a width change); the rail chrome shows none.
      screenOptions={({navigation, route}) => ({
        ...screenOptions,
        ...(navigation?.getState().routes[0]?.key === route.key ? {headerLeft: getLeftMainHeaderButtons} : undefined),
      })}>
      {MainDestinationScreens(MoreStack)}
      {CommonScreens(MoreStack)}
    </MoreStack.Navigator>
  );
};
