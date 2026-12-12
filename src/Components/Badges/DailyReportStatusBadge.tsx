import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Badge} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {DailyReportStatus} from '#src/Enums/DailyReportStatus';

interface DailyReportStatusBadgeProps {
  status: DailyReportStatus;
}

/**
 * Pill showing whether a daily report is still a draft (yellow, the user note color) or final (green).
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
      <Badge style={styles.badge}>{isFinal ? 'Final' : 'Draft'}</Badge>
    </View>
  );
};
