import {useNavigation} from '@react-navigation/native';
import React, {type ReactNode, useEffect} from 'react';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';

/**
 * Puts the dining screen's header buttons (`actions`, memoized by the caller) in the navigation header.
 */
export const useDiningHeader = (actions?: ReactNode) => {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({
      headerRight: actions ? () => <MaterialHeaderButtons>{actions}</MaterialHeaderButtons> : undefined,
    });
  }, [actions, navigation]);
};
