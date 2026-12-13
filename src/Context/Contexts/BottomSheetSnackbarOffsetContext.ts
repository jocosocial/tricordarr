import {createContext, useContext} from 'react';

/**
 * Lets a sheet's content report its on-screen height (plus handle) up to BottomSheetSnackbarContainer, so the sheet's
 * snackbar can sit above it. A no-op outside a sheet container.
 */
export const BottomSheetSnackbarOffsetContext = createContext<(height: number) => void>(() => {});

/** The setter for the enclosing sheet's height, as seen by its snackbar. */
export const useBottomSheetSnackbarOffset = () => useContext(BottomSheetSnackbarOffsetContext);
