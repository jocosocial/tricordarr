import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';

interface CommunitySupportStatusBadgeProps {
  status: CommunitySupportReportStatus;
}

/**
 * Pill showing a Community Support report's status: red for New (the unread badge colors), green for
 * Resolved, and yellow (the user note color) for In Progress and Info Only.
 */
export const CommunitySupportStatusBadge = ({status}: CommunitySupportStatusBadgeProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(() => {
    let backgroundColor = theme.colors.error;
    let color = theme.colors.onError;
    switch (status) {
      case CommunitySupportReportStatus.resolved:
        backgroundColor = theme.colors.twitarrPositiveButton;
        color = theme.colors.onTwitarrPositiveButton;
        break;
      case CommunitySupportReportStatus.inProgress:
      case CommunitySupportReportStatus.infoOnly:
        backgroundColor = theme.colors.twitarrYellow;
        color = theme.colors.onTwitarrYellow;
        break;
    }
    return StyleSheet.create({
      badge: {
        ...commonStyles.bold,
        ...commonStyles.paddingHorizontalSmall,
        backgroundColor,
        color,
      },
      badgeContainer: {
        ...commonStyles.justifyCenter,
      },
    });
  }, [commonStyles, status, theme.colors]);

  return (
    <View style={styles.badgeContainer}>
      <AppBadge style={styles.badge}>{CommunitySupportReportStatusHelpers.getLabel(status)}</AppBadge>
    </View>
  );
};
