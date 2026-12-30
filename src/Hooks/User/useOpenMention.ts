import {useCallback} from 'react';

import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Opens the profile of an @mentioned user. Passing this to a message is also what makes its mentions
 * highlighted and tappable.
 */
export const useOpenMention = () => {
  const openPath = useOpenPath();
  return useCallback(
    (mention: string) => {
      openPath(AppPaths.usernameProfile(mention.replace('@', '')));
    },
    [openPath],
  );
};
