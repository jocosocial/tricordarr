import React from 'react';
import {StyleSheet} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface ScheduleItemStatusBadgeProps {
  align?: 'left' | 'right';
  status?: string;
  /** Draw the badge in the warning color, for a status the user should not miss. */
  warning?: boolean;
}

/**
 * Show the status of a schedule item. Typically used in the upper right corner of a ScheduleItemCard.
 */
export const ScheduleItemStatusBadge = ({align, status, warning = false}: ScheduleItemStatusBadgeProps) => {
  const {commonStyles} = useStyles();

  const styles = StyleSheet.create({
    badge: {
      ...commonStyles.bold,
      ...commonStyles.paddingHorizontalSmall,
      ...(align === 'left' ? commonStyles.flexStart : align === 'right' ? commonStyles.flexEnd : undefined),
      ...(warning ? commonStyles.badgeWarning : undefined),
    },
  });

  if (!status) {
    return null;
  }

  return <AppBadge style={styles.badge}>{status}</AppBadge>;
};
