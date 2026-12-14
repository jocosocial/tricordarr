import {File} from 'expo-file-system';
import {useCallback} from 'react';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('usePickFile.ts');

/** Whether an error from the document picker only means the user backed out of it. */
export const isPickerCancelled = (error: unknown) => error instanceof Error && /cancell?ed/i.test(error.message);

/**
 * Returns a function that opens the system document picker for the given MIME types and resolves to the
 * picked file, or `undefined` when the user cancels. Any other failure is logged and shown in a snackbar
 * (`description` names the file in the message, e.g. "archive").
 */
export const usePickFile = (description: string) => {
  const {setSnackbarPayload} = useSnackbar();

  return useCallback(
    async (mimeTypes: string[]): Promise<File | undefined> => {
      try {
        const pick = await File.pickFileAsync({mimeTypes});
        if (pick.canceled || !pick.result) {
          return undefined;
        }
        return pick.result;
      } catch (error) {
        if (!isPickerCancelled(error)) {
          logger.error(`Failed to pick ${description}`, error);
          setSnackbarPayload({message: `Could not pick ${description}: ${error}`, messageType: 'error'});
        }
        return undefined;
      }
    },
    [description, setSnackbarPayload],
  );
};
