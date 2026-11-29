import {useFocusEffect} from '@react-navigation/native';
import {useCallback} from 'react';

import {useTabPressGuardRef} from '#src/Context/Contexts/TabPressGuardContext';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';

/**
 * Blocks every bottom tab press while the calling screen is focused, calling `onBlocked` for each
 * blocked press (typically to show a snackbar). The bottom tab navigator owns the listener; the
 * screen only declares the rule.
 */
export const useBlockTabPress = (onBlocked: () => void) => {
  const guardRef = useTabPressGuardRef();
  const onBlockedRef = useLatestRef(onBlocked);

  useFocusEffect(
    useCallback(() => {
      if (!guardRef) {
        return undefined;
      }
      const guard = () => onBlockedRef.current();
      guardRef.current = guard;
      return () => {
        if (guardRef.current === guard) {
          guardRef.current = null;
        }
      };
    }, [guardRef, onBlockedRef]),
  );
};
