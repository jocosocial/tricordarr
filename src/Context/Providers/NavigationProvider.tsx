import {useBackHandler} from '@react-native-community/hooks';
import {getActionFromState, type LinkingOptions, NavigationContainer} from '@react-navigation/native';
import React, {type PropsWithChildren, type ReactElement, useCallback, useMemo} from 'react';
import {PaperProvider} from 'react-native-paper';
import {HeaderButtonsProvider} from 'react-navigation-header-buttons/HeaderButtonsProvider';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {closeAllMenus} from '#src/Hooks/Menu/useMenu';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useServerUrl} from '#src/Hooks/Server/useServerUrl';
import {
  getActionFromStateWithDrawerRedirect,
  getStateFromPathWithDrawerRedirect,
} from '#src/Libraries/Drawer/DrawerLinking';
import {navigationLinking} from '#src/Libraries/Linking';
import {createLogger} from '#src/Libraries/Logger';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {isOtherAccountLink, stripLinkAccount} from '#src/Libraries/Notifications/AccountLink';
import {shouldRouteIncomingLink} from '#src/Libraries/UrlParser';
import type {RootStackParamList} from '#src/Navigation/Stacks/Root/RootStackComponents';

const logger = createLogger('NavigationProvider.tsx');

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
      // The account marker on a notification link picks the session, it is not a route param.
      // On a tablet chrome a link that is exactly a drawer destination opens in the More tab (Layout.md section 7.2).
      getStateFromPath: (path, options) => getStateFromPathWithDrawerRedirect(stripLinkAccount(path), options),
      getActionFromState: (state, options) => getActionFromStateWithDrawerRedirect(state, options, getActionFromState),
    }),
    [oobeCompleted, serverUrl, canonicalHostnames, currentAccountID],
  );

  /**
   * Callback to close all menus when navigation state changes at the root level.
   * This catches deep linking navigation that might not trigger nested navigator listeners.
   */
  const handleStateChange = useCallback(() => closeAllMenus(), []);

  /**
   * Consume Android Back at the true root so React Native does not finish the activity.
   * Nested screens still pop via React Navigation when canGoBack() is true.
   *
   * 20260827: I am worried this may be bit overzealous.
   */
  const handleRootBackPress = useCallback(() => {
    if (!navigationRef.isReady()) {
      return true;
    }
    if (navigationRef.canGoBack()) {
      return false;
    }
    return true;
  }, []);

  useBackHandler(handleRootBackPress);

  return (
    <NavigationContainer ref={navigationRef} linking={linking} theme={navTheme} onStateChange={handleStateChange}>
      <PaperProvider theme={theme}>
        <HeaderButtonsProvider stackType={'native'}>{children as ReactElement}</HeaderButtonsProvider>
      </PaperProvider>
    </NavigationContainer>
  );
};
