import {useRoute} from '@react-navigation/native';
import {createStackNavigator, type StackNavigatorProps} from '@react-navigation/stack';
import React from 'react';

import {renderRootBackButton} from '#src/Components/Buttons/HeaderButtons/DestinationRootBackButton';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {DESTINATION_SCREENS, type DestinationKey, getDestinationForTab} from '#src/Libraries/Drawer/Destinations';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import type {EmptyPaneContent} from '#src/Navigation/Split/EmptyPane';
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

/**
 * What the right pane says while nothing is open in it (a tablet with room for two panes): `EMPTY_PANES` for the
 * destinations that list something else, and otherwise `EMPTY_PANE`, as the lists of users do.
 */
const EMPTY_PANE: EmptyPaneContent = {
  icon: AppIcons.user,
  title: 'No user selected',
  text: 'Pick someone from the list to see their profile.',
};
const EMPTY_PANES: Partial<Record<DestinationKey, EmptyPaneContent>> = {
  settings: {
    icon: AppIcons.settings,
    title: 'No setting selected',
    text: 'Choose a page from the list. It opens here.',
  },
  help: {icon: AppIcons.help, title: 'No topic selected', text: 'Choose a topic from the manual. It opens here.'},
  admin: {icon: AppIcons.admin, title: 'No page selected', text: 'Choose an admin page from the list. It opens here.'},
  quartermaster: {
    icon: AppIcons.quartermaster,
    title: 'No item selected',
    text: 'Choose an item from the list to see its details.',
  },
  boardgames: {
    icon: AppIcons.games,
    title: 'No game selected',
    text: 'Choose a game from the list to see its details.',
  },
  diningMenus: {icon: AppIcons.dining, title: 'No menu selected', text: 'Choose a menu from the list. It opens here.'},
  eventFeedback: {
    icon: AppIcons.feedback,
    title: 'No event selected',
    text: 'Choose the event you hosted to fill in its form.',
  },
  hunts: {icon: AppIcons.hunts, title: 'No puzzle selected', text: 'Choose a hunt, then a puzzle. It opens here.'},
  // One text for the Moderator home, the reports and the log, which all share this pane.
  moderator: {
    icon: AppIcons.moderator,
    title: 'Nothing selected',
    text: 'Choose a report, a log entry or a tool from the list. It opens here.',
  },
};

/**
 * The stack inside one hidden destination tab, shared by all of them: it starts at the
 * destination its tab belongs to, read from the tab's route name, and holds every destination plus the common screens,
 * so anything opened from a destination stays in its tab. The Settings tab's stack also holds the Settings pages.
 * A destination that is a list (`pane` in the route table), such as the Directory or Settings, is a split stack. One that needs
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
        emptyPane={(destination && EMPTY_PANES[destination]) ?? EMPTY_PANE}>
        {CommonScreens(SplitDestinationStack, initialRouteName)}
        {destination === 'settings' ? SettingsDestinationScreens(SplitDestinationStack) : null}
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
