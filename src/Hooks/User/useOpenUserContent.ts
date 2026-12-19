import {useCallback} from 'react';

import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/** The kinds of one user's content a screen lists: their forums, forum posts and photostream images. */
export type UserContentKind = 'forumThreads' | 'forumPosts' | 'photostream';

/**
 * Returns a function that opens one of the per-user content screens (`UserContentKind`) for a user. It seeds the user header
 * cache first, so the screen renders its title at once from the `userID` route param.
 */
export const useOpenUserContent = () => {
  const openPath = useOpenPath();
  const {primeHeader} = useUserCacheReducer();
  return useCallback(
    (kind: UserContentKind, header: UserHeader) => {
      primeHeader(header);
      switch (kind) {
        case 'forumThreads':
          openPath(AppPaths.forumThreadUser(header.userID));
          break;
        case 'forumPosts':
          openPath(AppPaths.forumPostUser(header.userID));
          break;
        case 'photostream':
          openPath(AppPaths.photostreamUser(header.userID));
          break;
      }
    },
    [openPath, primeHeader],
  );
};
