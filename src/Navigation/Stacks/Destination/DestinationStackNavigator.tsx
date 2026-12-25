import {useRoute} from '@react-navigation/native';
import {createStackNavigator, type StackNavigatorProps} from '@react-navigation/stack';
import React from 'react';

import {renderRootBackButton} from '#src/Components/Buttons/HeaderButtons/DestinationRootBackButton';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {DESTINATION_SCREENS, getDestinationForTab} from '#src/Libraries/Drawer/Destinations';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {isListRoute, isMainRoute} from '#src/Navigation/Split/Panes';
import {createSidePaneStackNavigator, createSplitStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DestinationStackParamList} from '#src/Navigation/Stacks/Destination/DestinationStackComponents';
import {SettingsDestinationScreens} from '#src/Navigation/Stacks/Settings/SettingsDestinationScreens';

const DestinationStack = createStackNavigator<DestinationStackParamList>();
// Made here, not in the component: a navigator made on every render remounts its screens.
const SplitDestinationStack = createSplitStackNavigator<DestinationStackParamList>();
const SidePaneDestinationStack = createSidePaneStackNavigator<DestinationStackParamList>();

/** What the right pane says while nobody is open in it (a tablet with room for two panes). */
const EMPTY_PANE = {
  icon: AppIcons.user,
  title: 'No user selected',
  text: 'Pick someone from the list to see their profile.',
};

/**
 * The stack inside one hidden destination tab, shared by all of them: it starts at the
 * destination its tab belongs to, read from the tab's route name, and holds every destination plus the common screens,
 * so anything opened from a destination stays in its tab. The Settings tab's stack also holds the Settings pages.
 * A destination that is a list (`pane` in the route table), all of them lists of users, is a split stack. One that needs
 * the wide part of the screen, such as the performers, is a side pane stack.
 */
export const DestinationStackNavigator = () => {
  const {screenOptions: baseOptions} = useStyles();
  const destination = getDestinationForTab(useRoute().name);
  const initialRouteName = destination ? DESTINATION_SCREENS[destination] : CommonStackComponents.settingsScreen;

  // A destination at the root of its tab gets a Back arrow to the tab the user came from (the bottom bar chrome;
  // the rail chrome shows none, its hamburger is in the rail). No hamburger: the drawer is reached from the main tabs.
  const screenOptions: StackNavigatorProps['screenOptions'] = ({navigation, route}) => ({
    ...baseOptions,
    ...(navigation?.getState().routes[0]?.key === route.key ? {headerLeft: renderRootBackButton} : undefined),
  });

  if (isListRoute(initialRouteName)) {
    return (
      <SplitDestinationStack.Navigator
        initialRouteName={initialRouteName}
        screenLayout={renderMaintenanceLayout}
        screenOptions={screenOptions}
        emptyPane={EMPTY_PANE}>
        {CommonScreens(SplitDestinationStack, initialRouteName)}
      </SplitDestinationStack.Navigator>
    );
  }

  if (isMainRoute(initialRouteName)) {
    return (
      <SidePaneDestinationStack.Navigator
        initialRouteName={initialRouteName}
        screenLayout={renderMaintenanceLayout}
        screenOptions={screenOptions}>
        {CommonScreens(SidePaneDestinationStack, initialRouteName)}
      </SidePaneDestinationStack.Navigator>
    );
  }

  return (
    <DestinationStack.Navigator
      initialRouteName={initialRouteName}
      screenLayout={renderMaintenanceLayout}
      screenOptions={screenOptions}>
      {CommonScreens(DestinationStack, initialRouteName)}
      {destination === 'settings' ? SettingsDestinationScreens(DestinationStack) : null}
    </DestinationStack.Navigator>
  );
};
