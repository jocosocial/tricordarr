import {useCallback} from 'react';
import {Linking} from 'react-native';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useOpenExternalUrl.ts');

/**
 * Returns a stable `(url) => void` that opens a URL with the OS (browser, mail client, or the app
 * registered for the scheme) via Linking.openURL. A failure is logged and shown as an error
 * snackbar (optionally with a custom message) instead of becoming an unhandled rejection. Use in
 * place of raw `Linking.openURL` in handlers.
 */
export const useOpenExternalUrl = (errorMessage = 'Unable to open the link.') => {
  const {setSnackbarPayload} = useSnackbar();
  return useCallback(
    (url: string) => {
      Linking.openURL(url).catch(error => {
        logger.error('Failed to open external URL', url, error);
        setSnackbarPayload({message: errorMessage, messageType: 'error'});
      });
    },
    [errorMessage, setSnackbarPayload],
  );
};
