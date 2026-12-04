import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';

import type {SnackbarPayload} from '#src/Types';

interface SnackbarContextType {
  snackbarPayload?: SnackbarPayload;
  setSnackbarPayload: Dispatch<SetStateAction<SnackbarPayload | undefined>>;
  snackbarTry: (callback: () => void | Promise<void>) => () => void;
}

export const SnackbarContext = createContext(<SnackbarContextType>{});

export const useSnackbar = () => useContext(SnackbarContext);
