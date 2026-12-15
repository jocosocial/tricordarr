import {useCallback} from 'react';

import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
  const navigation = useCommonStack();
  const {primeHeader} = useUserCacheReducer();
  return useCallback(
    (screen: UserContentScreen, header: UserHeader) => {
      primeHeader(header);
      switch (screen) {
        case CommonStackComponents.forumThreadUserScreen:
          navigation.push(CommonStackComponents.forumThreadUserScreen, {userID: header.userID});
          break;
        case CommonStackComponents.forumPostUserScreen:
          navigation.push(CommonStackComponents.forumPostUserScreen, {userID: header.userID});
          break;
        case CommonStackComponents.photostreamUserScreen:
          navigation.push(CommonStackComponents.photostreamUserScreen, {userID: header.userID});
          break;
      }
    },
    [navigation, primeHeader],
  );
};
