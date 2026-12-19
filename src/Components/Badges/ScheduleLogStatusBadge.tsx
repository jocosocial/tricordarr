import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface ScheduleLogStatusBadgeProps {
  failed: boolean;
}

/**
 * Pill showing whether a schedule update succeeded (green) or failed (red).
 */
export const ScheduleLogStatusBadge = ({failed}: ScheduleLogStatusBadgeProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          ...commonStyles.bold,
          ...commonStyles.paddingHorizontalSmall,
          backgroundColor: failed ? theme.colors.error : theme.colors.twitarrPositiveButton,
          color: failed ? theme.colors.onError : theme.colors.onTwitarrPositiveButton,
        },
        badgeContainer: {
          ...commonStyles.flexRow,
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles, failed, theme.colors],
  );

  return (
    <View style={styles.badgeContainer}>
      <AppBadge style={styles.badge}>{failed ? 'Failed' : 'Success'}</AppBadge>
    </View>
  );
};
