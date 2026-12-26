import {useNavigation} from '@react-navigation/native';
import {useCallback} from 'react';

import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Returns a function that closes the call screen it is called from, back to wherever the user was. The call screens sit
 * over the tabs (`CallScreens.ts`). An app started by an incoming call's link has nothing beneath the call, so it gets
 * the tabs in its place instead.
 */
export const useLeaveCallScreen = () => {
  const navigation = useNavigation();
  const openPath = useOpenPath();

  return useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      openPath(AppPaths.home(), {mode: 'replace'});
    }
  }, [navigation, openPath]);
};
