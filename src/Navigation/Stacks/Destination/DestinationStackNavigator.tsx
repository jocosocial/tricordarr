import {useRoute} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {renderRootBackButton} from '#src/Components/Buttons/HeaderButtons/DestinationRootBackButton';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {DESTINATION_SCREENS, getDestinationForTab} from '#src/Libraries/Drawer/Destinations';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import type {DestinationStackParamList} from '#src/Navigation/Stacks/Destination/DestinationStackComponents';
import {MainDestinationScreens} from '#src/Navigation/Stacks/Main/MainDestinationScreens';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {SettingsDestinationScreens} from '#src/Navigation/Stacks/Settings/SettingsDestinationScreens';

const DestinationStack = createStackNavigator<DestinationStackParamList>();

/**
 * The stack inside one hidden destination tab (Layout.md section 7.2), shared by all of them: it starts at the
 * destination its tab belongs to, read from the tab's route name, and holds every destination plus the common screens,
 * so anything opened from a destination stays in its tab. The Settings tab's stack also holds the Settings pages.
 */
export const DestinationStackNavigator = () => {
  const {screenOptions} = useStyles();
  const destination = getDestinationForTab(useRoute().name);
  const initialRouteName = destination ? DESTINATION_SCREENS[destination] : MainStackComponents.settingsScreen;

  return (
    <DestinationStack.Navigator
      initialRouteName={initialRouteName}
      // A destination at the root of its tab gets a Back arrow to the tab the user came from (the bottom bar chrome;
      // the rail chrome shows none, its hamburger is in the rail). No hamburger: the drawer is reached from the main tabs.
      screenOptions={({navigation, route}) => ({
        ...screenOptions,
        ...(navigation?.getState().routes[0]?.key === route.key ? {headerLeft: renderRootBackButton} : undefined),
      })}>
      {MainDestinationScreens(DestinationStack, initialRouteName)}
      {CommonScreens(DestinationStack, initialRouteName)}
      {destination === 'settings' ? SettingsDestinationScreens(DestinationStack) : null}
    </DestinationStack.Navigator>
  );
};
