import {type LinkingOptions, NavigationContainer} from '@react-navigation/native';
import React, {type PropsWithChildren, type ReactElement, useCallback, useMemo} from 'react';
import {PaperProvider} from 'react-native-paper';
import {HeaderButtonsProvider} from 'react-navigation-header-buttons/HeaderButtonsProvider';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {closeAllMenus} from '#src/Hooks/Menu/useMenu';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useServerUrl} from '#src/Hooks/Server/useServerUrl';
import {getExternalLinkState} from '#src/Libraries/InAppLink';
import {navigationLinking} from '#src/Libraries/Linking';
import {createLogger} from '#src/Libraries/Logger';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {isOtherAccountLink} from '#src/Libraries/Notifications/AccountLink';
import {hideSplash} from '#src/Libraries/Splash';
import {shouldRouteIncomingLink} from '#src/Libraries/UrlParser';
import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';

const logger = createLogger('NavigationProvider.tsx');

/**
 * The navigation container, with the linking config and the checks that decide which incoming links it routes.
 *
 * It registers no Android Back handler of its own. The container pops screens and goes back through the tab history
 * (Today is its floor, see `withTodayHistoryFloor`); an open drawer, lightbox, bottom sheet or FAB group takes Back
 * before it; and at Today's root nothing is left to take it, so the system finishes the activity, as in any Android
 * app.
 */
export const NavigationProvider = ({children}: PropsWithChildren) => {
  const {navTheme, theme} = useAppTheme();
  const serverProfile = useServerProfile();
  const {oobeCompleted} = useOobe();
  const serverUrl = useServerUrl();
  const {currentAccount} = useSession();
  const currentAccountID = currentAccount?.accountID ?? null;
  const canonicalHostnames = serverProfile.canonicalHostnames;

  /**
   * Add the session-dependent checks to the static linking config. ForeignLinkHandler tells the
   * user about the links this drops for belonging to another server. AccountLinkHandler picks up
   * the ones dropped for belonging to another account (notification taps) and switches to it.
   */
  const linking = useMemo<LinkingOptions<RootStackParamList>>(
    () => ({
      ...navigationLinking,
      filter: url => {
        if (navigationLinking.filter && !navigationLinking.filter(url)) {
          return false;
        }
        const shouldRoute =
          shouldRouteIncomingLink(url, oobeCompleted, serverUrl, canonicalHostnames) &&
          !isOtherAccountLink(url, currentAccountID);
        if (!shouldRoute) {
          logger.info('Not routing incoming link', url);
        }
        return shouldRoute;
      },
      // The account marker on a notification link picks the session, it is not a route param. Params only the app may
      // set (elevation, the moderator intent) are dropped, and so is a link to a screen whose path is internal to the app, since
      // this is where links from outside arrive.
      getStateFromPath: getExternalLinkState,
    }),
    [oobeCompleted, serverUrl, canonicalHostnames, currentAccountID],
  );

  /**
   * Callback to close all menus when navigation state changes at the root level.
   * This catches deep linking navigation that might not trigger nested navigator listeners.
   */
  const handleStateChange = useCallback(() => closeAllMenus(), []);

  // onReady waits for the first navigator to mount, which happens only after the settings, the initial link and the query
  // cache have loaded. So the splash covers all of them.
  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking}
      theme={navTheme}
      onReady={hideSplash}
      onStateChange={handleStateChange}>
      <PaperProvider theme={theme}>
        <HeaderButtonsProvider stackType={'native'}>{children as ReactElement}</HeaderButtonsProvider>
      </PaperProvider>
    </NavigationContainer>
  );
};
