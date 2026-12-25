import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useRailWidth} from '#src/Hooks/Layout/useRailWidth';

/** The empty space beside the screens that the collapsed navigation rail sits in (see NavigationRailLayer). */
export const NavigationRailSpacer = () => {
  const width = useRailWidth();
  const styles = useMemo(() => StyleSheet.create({spacer: {width}}), [width]);
  return <View style={styles.spacer} />;
};
