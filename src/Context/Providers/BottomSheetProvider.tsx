import {BottomSheetModalProvider} from '@gorhom/bottom-sheet';
import type {PropsWithChildren} from 'react';

import {DownloadSheetProvider} from '#src/Context/Providers/DownloadSheetProvider';
import {PostReactionProvider} from '#src/Context/Providers/PostReactionProvider';
import {ShareSheetProvider} from '#src/Context/Providers/ShareSheetProvider';

/**
 * Owns Gorhom's BottomSheetModalProvider and the sheet contexts (share, download, post reactions)
 * so their sheets stay mounted when Paper menus unmount their children.
 */
export const BottomSheetProvider = ({children}: PropsWithChildren) => {
  return (
    <BottomSheetModalProvider>
      <ShareSheetProvider>
        <DownloadSheetProvider>
          <PostReactionProvider>{children}</PostReactionProvider>
        </DownloadSheetProvider>
      </ShareSheetProvider>
    </BottomSheetModalProvider>
  );
};
