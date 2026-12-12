import React, {type PropsWithChildren, useCallback} from 'react';
import {Linking} from 'react-native';

import {LinkingContext} from '#src/Context/Contexts/LinkingContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {getDrawerRedirectForLinkRoute, openDrawerTargetFromLink} from '#src/Libraries/Drawer/DrawerLinking';
import {createLogger} from '#src/Libraries/Logger';
import {isNavigationReady, push} from '#src/Libraries/NavigationRef';
import {isEmulator, isIOS} from '#src/Libraries/Platform/Detection';
import {findRouteByScreen, parseDeepLinkUrl, pushableRoutes} from '#src/Libraries/RouteDefinitions';
import {appUrl, extractPathFromTricordarrUrl, extractPathFromWebUrl, isTwitarrUrl} from '#src/Libraries/UrlParser';

const logger = createLogger('LinkingProvider.tsx');

export const LinkingProvider = ({children}: PropsWithChildren) => {
  const serverProfile = useServerProfile();
  const {serverUrl} = useSwiftarrQueryClient();
  const {setSnackbarPayload} = useSnackbar();

  /**
   * Transform a URL path for the app's deep linking scheme.
   * Handles /fez -> /lfg translation.
   *
   * Attempts to use push navigation for a better back button experience.
   * Falls back to Linking.openURL() if the URL can't be parsed or navigation isn't ready.
   */
  const openAppUrl = useCallback(
    (targetUrl: string, queryParams?: Record<string, string | number | boolean>) => {
      // Build URL with query parameters if provided
      let finalUrl = targetUrl;
      if (queryParams && Object.keys(queryParams).length > 0) {
        const queryString = Object.entries(queryParams)
          .map(([key, value]) => {
            const stringValue =
              typeof value === 'boolean' ? String(value) : typeof value === 'number' ? String(value) : value;
            return `${encodeURIComponent(key)}=${encodeURIComponent(stringValue)}`;
          })
          .join('&');
        finalUrl = `${targetUrl}?${queryString}`;
      }

      // Handle /fez -> /lfg translation
      if (finalUrl.includes('/fez')) {
        finalUrl = finalUrl.replace('/fez', '/lfg');
      }

      // Try to use push navigation for better back button behavior
      const path = extractPathFromTricordarrUrl(finalUrl);
      if (path && isNavigationReady()) {
        const parsed = parseDeepLinkUrl(path);
        if (parsed) {
          // Check if the route is pushable (CommonStackComponent available in all stacks)
          const route = findRouteByScreen(parsed.screen);
          const isPushable = route && pushableRoutes.some(r => r.screen === route.screen);

          // On a tablet chrome a link to a drawer destination opens it in the More tab, as the rail does.
          const drawerTarget = isPushable ? getDrawerRedirectForLinkRoute(parsed.screen, parsed.params) : null;
          if (drawerTarget && openDrawerTargetFromLink(drawerTarget)) {
            logger.debug('Opening in the More tab', drawerTarget.name);
            return;
          }

          if (isPushable) {
            logger.debug('Push navigating to', parsed.screen, parsed.params);
            push(parsed.screen, parsed.params);
            return;
          } else {
            // For stack-specific screens, fall back to Linking.openURL()
            // React Navigation's linking system handles tab navigation correctly
            logger.debug('Stack-specific screen, using Linking.openURL for', finalUrl);
            Linking.openURL(finalUrl).catch(err => {
              logger.error('Failed to open URL:', finalUrl, err);
              setSnackbarPayload({message: 'Failed to open URL: ' + finalUrl, messageType: 'error'});
            });
            return;
          }
        }
      }

      // Fall back to Linking.openURL() for unrecognized routes
      logger.debug('Falling back to Linking.openURL for', finalUrl);
      Linking.openURL(finalUrl).catch(err => {
        logger.error('Failed to open URL:', finalUrl, err);
        setSnackbarPayload({message: 'Failed to open URL: ' + finalUrl, messageType: 'error'});
      });
    },
    [setSnackbarPayload],
  );

  /**
   * Open a Twitarr URL. This handles:
   * - App-scheme URLs (`tricordarr://puzzle/...`) already in deep-link form
   * - Relative URLs (starting with /) by converting to tricordarr:// deep links
   * - URLs matching the current server or canonical hostnames
   * - External URLs (opened directly)
   *
   * This only covers links tapped inside the app. Links from outside it arrive through iOS
   * Universal Links and Android App Links, which can't cover non-public servers and only claim
   * the hosts in `universalLinkHosts`. I also want to translate certain URLs until we fix the
   * upstream. So this exists.
   *
   * https://github.com/jocosocial/tricordarr/issues/252
   */
  const openWebUrl = useCallback(
    (url: string) => {
      const appPath = extractPathFromTricordarrUrl(url);
      if (appPath !== undefined) {
        openAppUrl(appUrl(appPath));
        return;
      }

      if (isTwitarrUrl(url, serverUrl, serverProfile.canonicalHostnames)) {
        openAppUrl(appUrl(extractPathFromWebUrl(url)));
        return;
      }

      // External URL - open directly
      if (url.startsWith('mailto:') && isIOS) {
        isEmulator()
          .then(emulator => {
            if (emulator) {
              setSnackbarPayload({message: 'mail links on iPhone simulator are not supported', messageType: 'error'});
              return;
            }
            Linking.openURL(url).catch(err => {
              logger.error('Failed to open external URL:', url, err);
              setSnackbarPayload({message: 'Failed to open URL: ' + url, messageType: 'error'});
            });
          })
          .catch(err => logger.error('Failed to check for an emulator before opening URL:', url, err));
        return;
      }
      Linking.openURL(url).catch(err => {
        logger.error('Failed to open external URL:', url, err);
        setSnackbarPayload({message: 'Failed to open URL: ' + url, messageType: 'error'});
      });
    },
    [serverUrl, serverProfile.canonicalHostnames, openAppUrl, setSnackbarPayload],
  );

  return (
    <LinkingContext.Provider
      value={{
        openWebUrl,
        openAppUrl,
      }}>
      {children}
    </LinkingContext.Provider>
  );
};
