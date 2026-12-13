import {useRoute} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {DESTINATION_SCREENS, getDestinationForTab} from '#src/Libraries/Drawer/Destinations';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import type {DestinationStackParamList} from '#src/Navigation/Stacks/Destination/DestinationStackComponents';
import {MainDestinationScreens} from '#src/Navigation/Stacks/Main/MainDestinationScreens';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';

const DestinationStack = createStackNavigator<DestinationStackParamList>();

/**
 * The stack inside one hidden destination tab (Layout.md section 7.2), shared by all of them: it starts at the
 * destination its tab belongs to, read from the tab's route name, and holds every destination plus the common screens,
 * so anything opened from a destination stays in its tab.
 */
export const DestinationStackNavigator = () => {
  const {screenOptions} = useStyles();
  const {getLeftMainHeaderButtons} = useDrawer();
  const destination = getDestinationForTab(useRoute().name);
  const initialRouteName = destination ? DESTINATION_SCREENS[destination] : MainStackComponents.mainSettingsScreen;

  return (
    <DestinationStack.Navigator
      initialRouteName={initialRouteName}
      // A destination at the root of its tab has no back button, so it takes the header hamburger where the chrome
      // shows one (the bottom bar); the rail chrome shows none, since its hamburger is in the rail.
      screenOptions={({navigation, route}) => ({
        ...screenOptions,
        ...(navigation?.getState().routes[0]?.key === route.key ? {headerLeft: getLeftMainHeaderButtons} : undefined),
      })}>
      {MainDestinationScreens(DestinationStack)}
      {CommonScreens(DestinationStack)}
    </DestinationStack.Navigator>
  );
};
