import React, {type PropsWithChildren, useCallback} from 'react';
import {Linking} from 'react-native';

import {LinkingContext} from '#src/Context/Contexts/LinkingContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {resolveInAppLink, stripAppOnlyParams} from '#src/Libraries/InAppLink';
import {createLogger} from '#src/Libraries/Logger';
import {isNavigationReady} from '#src/Libraries/NavigationRef';
import {openPath} from '#src/Libraries/OpenPath';
import {isEmulator, isIOS} from '#src/Libraries/Platform/Detection';
import {appUrl, extractPathFromTricordarrUrl, extractPathFromWebUrl, isTwitarrUrl} from '#src/Libraries/UrlParser';

const logger = createLogger('LinkingProvider.tsx');

/**
 * Provides `openAppUrl` and `openWebUrl`, the ways to open a link from inside the app.
 */
export const LinkingProvider = ({children}: PropsWithChildren) => {
  const serverProfile = useServerProfile();
  const {serverUrl} = useSwiftarrQueryClient();
  const {setSnackbarPayload} = useSnackbar();

  /**
   * Open a URL in the app's deep linking scheme.
   *
   * Attempts to use push navigation for a better back button experience.
   * Falls back to Linking.openURL() if the URL can't be parsed or navigation isn't ready.
   */
  const openAppUrl = useCallback(
    (targetUrl: string, queryParams?: Record<string, string | number | boolean>) => {
      // Build URL with query parameters if provided
      // A link in content or a notification log is not the app's own path, so it cannot carry elevation.
      let finalUrl = stripAppOnlyParams(targetUrl);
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

      // Try to use push navigation for better back button behavior
      const path = extractPathFromTricordarrUrl(finalUrl);
      if (path && isNavigationReady()) {
        // Resolved by React Navigation's own matcher so it agrees with links from outside the app.
        const parsed = resolveInAppLink(path);
        if (parsed?.internal) {
          // A screen only the app's own paths open (the setup flow, a call): a link in content or a notification log
          // never does.
          logger.warn('Refusing a link to a screen that is internal to the app', parsed.screen);
          setSnackbarPayload({message: 'That link cannot be opened.', messageType: 'error'});
          return;
        }
        if (parsed) {
          // Pushable: a CommonStackComponent available in all stacks
          if (parsed.pushable) {
            logger.debug('Push navigating to', parsed.screen, parsed.params);
            openPath(path);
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
