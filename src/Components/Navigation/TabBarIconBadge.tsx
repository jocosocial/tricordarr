import React, {useMemo} from 'react';
import {StyleSheet, type TextStyle, View} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';

interface TabBarIconBadgeProps {
  badge: string | number;
  badgeStyle: TextStyle;
  testID?: string;
}

/** Paper's bottom bar badge size. */
const BADGE_SIZE = 16;

/**
 * A count badge over a bottom bar icon, for a tab whose badge is not the default color (Paper's own bar badge cannot be
 * styled). Rendered beside the icon inside Paper's icon wrapper and placed where Paper puts its badge: the wrapper
 * starts 4pt below the icon container Paper measures from, and the badge hangs further right the longer its text is.
 */
export const TabBarIconBadge = ({badge, badgeStyle, testID}: TabBarIconBadgeProps) => {
  const overhang = String(badge).length * -2;
  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          position: 'absolute',
          top: -2,
          left: 0,
          right: overhang,
        },
      }),
    [overhang],
  );
  return (
    <View style={styles.container} pointerEvents={'none'}>
      <AppBadge size={BADGE_SIZE} style={badgeStyle} testID={testID}>
        {badge}
      </AppBadge>
    </View>
  );
};
