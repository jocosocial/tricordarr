import React, {type PropsWithChildren, useState} from 'react';

import {AppSnackbar} from '#src/Components/Snackbars/AppSnackbar';
import {BottomSheetSnackbarOffsetContext} from '#src/Context/Contexts/BottomSheetSnackbarOffsetContext';
import {styleDefaults} from '#src/Context/Providers/StyleProvider';

/**
 * Gorhom `containerComponent` so AppSnackbar renders in the same overlay as the
 * sheet. The screen's own snackbar lives inline in AppView, underneath the sheet
 * overlay, which is why one is needed here (same reason Lightbox owns
 * ImageViewerSnackbar). Offset is sheet height plus a small gap so the toast
 * sits clearly above the handle; the sheet already covers the bottom inset.
 */
export const BottomSheetSnackbarContainer = ({children}: PropsWithChildren) => {
  const [sheetHeight, setSheetHeight] = useState(0);
  const bottomOffset = sheetHeight + styleDefaults.marginSize * 1.5;

  return (
    <BottomSheetSnackbarOffsetContext.Provider value={setSheetHeight}>
      {children}
      <AppSnackbar ignoreBottomInset bottomOffset={bottomOffset} />
    </BottomSheetSnackbarOffsetContext.Provider>
  );
};
