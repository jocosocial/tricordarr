import {useCallback} from 'react';

import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/** The screens that list one user's content: their forums, forum posts and photostream images. */
export type UserContentScreen =
  | typeof CommonStackComponents.forumThreadUserScreen
  | typeof CommonStackComponents.forumPostUserScreen
  | typeof CommonStackComponents.photostreamUserScreen;

/**
 * Returns a function that opens one of the per-user content screens for a user. It seeds the user header
 * cache first, so the screen renders its title at once from the `userID` route param.
 */
export const useOpenUserContent = () => {
  const openPath = useOpenPath();
  const {primeHeader} = useUserCacheReducer();
  return useCallback(
    (screen: UserContentScreen, header: UserHeader) => {
      primeHeader(header);
      switch (screen) {
        case CommonStackComponents.forumThreadUserScreen:
          openPath(AppPaths.forumThreadUser(header.userID));
          break;
        case CommonStackComponents.forumPostUserScreen:
          openPath(AppPaths.forumPostUser(header.userID));
          break;
        case CommonStackComponents.photostreamUserScreen:
          openPath(AppPaths.photostreamUser(header.userID));
          break;
      }
    },
    [openPath, primeHeader],
  );
};
