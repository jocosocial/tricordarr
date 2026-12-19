import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {DailyReportStatus} from '#src/Enums/DailyReportStatus';

interface DailyReportStatusBadgeProps {
  status: DailyReportStatus;
}

/**
 * Pill showing a daily report's status.
 */
export const DailyReportStatusBadge = ({status}: DailyReportStatusBadgeProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const isFinal = status === DailyReportStatus.final;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          ...commonStyles.bold,
          ...commonStyles.paddingHorizontalSmall,
          backgroundColor: isFinal ? theme.colors.twitarrPositiveButton : theme.colors.twitarrYellow,
          color: isFinal ? theme.colors.onTwitarrPositiveButton : theme.colors.onTwitarrYellow,
        },
        badgeContainer: {
          ...commonStyles.justifyCenter,
        },
      }),
    [commonStyles, isFinal, theme.colors],
  );

  return (
    <View style={styles.badgeContainer}>
      <AppBadge style={styles.badge}>{isFinal ? 'Final' : 'Draft'}</AppBadge>
    </View>
  );
};
