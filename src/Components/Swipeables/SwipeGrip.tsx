import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface SwipeGripProps {
  side: 'left' | 'right';
}

/** How far the grip sits from the row's edge. With its width it must stay inside a row's side padding. */
const EDGE_INSET = 3;

const fixedStyles = StyleSheet.create({
  // Spans the row's height so the pill is centered however tall the row is.
  track: {position: 'absolute', top: 0, bottom: 0, justifyContent: 'center'},
  left: {left: EDGE_INSET},
  right: {right: EDGE_INSET},
  // Part transparent, so it stays soft on a plain row and still shows on a highlighted one.
  pill: {width: 2, height: 32, borderRadius: 1, opacity: 0.45},
});

/**
 * A small pill on a row's edge that shows the row can be swiped from that side. It is decoration only: it takes no
 * touches and screen readers skip it. Place it inside the row so that it moves with the row.
 */
export const SwipeGrip = ({side}: SwipeGripProps) => {
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        track: {...fixedStyles.track, ...fixedStyles[side]},
        pill: {...fixedStyles.pill, backgroundColor: theme.colors.outline},
      }),
    [side, theme.colors.outline],
  );

  return (
    <View
      style={styles.track}
      pointerEvents={'none'}
      accessibilityElementsHidden={true}
      importantForAccessibility={'no-hide-descendants'}>
      <View style={styles.pill} />
    </View>
  );
};
