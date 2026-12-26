import {useNavigation} from '@react-navigation/native';
import {createStackNavigator, type StackNavigationProp} from '@react-navigation/stack';
import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {useLayout} from '#src/Context/Contexts/LayoutContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {isCallScreen} from '#src/Libraries/Call/CallScreens';
import {createLogger} from '#src/Libraries/Logger';
import {consumeStashedNavigationState, markNavigationReady, navigationRef} from '#src/Libraries/NavigationRef';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {OobeStackNavigator} from '#src/Navigation/Stacks/Oobe/OobeStackNavigator';
import {RootStackComponents, type RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {BottomTabNavigator} from '#src/Navigation/Tabs/Bottom/BottomTabNavigator';
import {KrakenTalkActiveCallScreen} from '#src/Screens/KrakenTalk/KrakenTalkActiveCallScreen';
import {KrakenTalkCreateScreen} from '#src/Screens/KrakenTalk/KrakenTalkCreateScreen';
import {KrakenTalkHelpScreen} from '#src/Screens/KrakenTalk/KrakenTalkHelpScreen';
import {KrakenTalkReceiveScreen} from '#src/Screens/KrakenTalk/KrakenTalkReceiveScreen';
import {LighterScreen} from '#src/Screens/Main/LighterScreen';

const logger = createLogger('RootStackNavigator.tsx');

/**
 * Whether moving between these two root routes should clear the snackbar. Entering or leaving a call keeps it, since a
 * call screen reports why the call ended or failed just as it goes back.
 */
const clearsSnackbar = (previous: string | undefined, current: string | undefined): boolean =>
  previous !== undefined && current !== previous && !isCallScreen(previous) && !isCallScreen(current);

const hiddenStyles = StyleSheet.create({
  hidden: {flex: 1, opacity: 0},
  visible: {flex: 1},
});

export const RootStackNavigator = () => {
  const {screenOptions} = useStyles();
  const Stack = createStackNavigator<RootStackParamList>();
  const {oobeCompleted, resumeMode} = useOobe();
  const {currentSession} = useSession();
  const {setHasUnsavedWork} = useErrorHandler();
  const {setSnackbarPayload} = useSnackbar();
  const {footerHeight} = useLayout();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const navChrome = useNavChrome();
  // Store the last known footer height so we can restore it when navigating back
  const lastKnownFooterHeightRef = useRef<number>(0);
  // Track the previous root-level route so we only clear the snackbar on root route changes
  const previousRootRouteRef = useRef<string | undefined>(undefined);

  // Clear or restore footerHeight based on current route
  useEffect(() => {
    const unsubscribe = navigation.addListener('state', () => {
      const state = navigation.getState();
      const currentRoute = state?.routes[state.index];
      if (currentRoute?.name !== RootStackComponents.rootContentScreen) {
        // Navigating away - save current height and clear it
        if (footerHeight.value > 0) {
          lastKnownFooterHeightRef.current = footerHeight.value;
          logger.debug('Saving footerHeight', lastKnownFooterHeightRef.current);
        }
        logger.debug('Navigating away from RootContentScreen, clearing footerHeight');
        footerHeight.set(0);
      } else {
        // Navigating back to RootContentScreen - restore height. A rail has no footer, so a height saved while the
        // bottom bar showed (before a rotation) is stale and the rail keeps it at 0.
        if (lastKnownFooterHeightRef.current > 0 && navChrome === 'bottomBar') {
          logger.debug('Restoring footerHeight to', lastKnownFooterHeightRef.current);
          footerHeight.set(lastKnownFooterHeightRef.current);
        }
      }
    });

    return unsubscribe;
  }, [navigation, footerHeight, navChrome]);

  // A flow that switched sessions mid-stack (Settings > Server URL) stashed
  // its navigation state before the SessionBoundaryProvider remount reset it. Put it back as soon as this
  // navigator has mounted. It would flash the initial route (Today) for a frame, so it stays invisible until
  // the state is restored. Anything waiting to navigate goes after that, or the restore would undo it.
  const [stashed] = useState(() => consumeStashedNavigationState());
  const [restoring, setRestoring] = useState(!!stashed);
  useEffect(() => {
    if (stashed) {
      navigationRef.resetRoot(stashed);
      setRestoring(false);
    }
    return markNavigationReady();
  }, [stashed]);

  // Setup is where a session gets created, so a device with no session goes there even if it
  // completed setup before (every session was removed, or storage was reset). A setup flow that
  // just changed the session (any mode) also comes back here to finish its last steps.
  let initialRouteName: RootStackComponents = RootStackComponents.oobeStackNavigator;
  if (oobeCompleted && currentSession && !resumeMode) {
    initialRouteName = RootStackComponents.rootContentScreen;
  }

  // The call screens cover the tabs and the rail, so ending a call pops back to exactly where the user was. They get
  // the maintenance card like the screens inside the tabs, and show a header the root's other screens do not.
  return (
    <View style={restoring ? hiddenStyles.hidden : hiddenStyles.visible}>
      <Stack.Navigator
        initialRouteName={initialRouteName}
        screenOptions={{...screenOptions, headerShown: false}}
        screenListeners={{
          state: () => {
            logger.debug('navigation state change handler.');
            setHasUnsavedWork(false);
            // KrakenTalk call declined messages highlighted that this was previously
            // clearing the snackbar too aggressively.
            const state = navigation.getState();
            const currentRootRoute = state?.routes[state.index]?.name;
            if (clearsSnackbar(previousRootRouteRef.current, currentRootRoute)) {
              setSnackbarPayload(undefined);
            }
            previousRootRouteRef.current = currentRootRoute;
          },
        }}>
        <Stack.Screen name={RootStackComponents.oobeStackNavigator} component={OobeStackNavigator} />
        <Stack.Screen name={RootStackComponents.rootContentScreen} component={BottomTabNavigator} />
        <Stack.Screen name={RootStackComponents.lighterScreen} component={LighterScreen} />
        <Stack.Group screenLayout={renderMaintenanceLayout} screenOptions={{headerShown: true}}>
          <Stack.Screen
            name={RootStackComponents.krakenTalkCreateScreen}
            component={KrakenTalkCreateScreen}
            options={{title: 'New Call'}}
          />
          <Stack.Screen
            name={RootStackComponents.krakenTalkReceiveScreen}
            component={KrakenTalkReceiveScreen}
            options={{title: 'Incoming Call'}}
          />
          <Stack.Screen
            name={RootStackComponents.krakenTalkActiveCallScreen}
            component={KrakenTalkActiveCallScreen}
            options={{title: 'Call', headerShown: false}}
          />
          <Stack.Screen
            name={RootStackComponents.krakenTalkHelpScreen}
            component={KrakenTalkHelpScreen}
            options={{title: 'KrakenTalk Help'}}
          />
        </Stack.Group>
      </Stack.Navigator>
    </View>
  );
};
