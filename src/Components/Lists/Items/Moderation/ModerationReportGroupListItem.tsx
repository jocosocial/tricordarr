import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useModeration} from '#src/Context/Contexts/ModerationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ReportTypeHelpers} from '#src/Helpers/Enums/ReportTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import type {ReportContentGroup} from '#src/Libraries/Moderation/ReportContentGroup';
import {getModerateScreenPath} from '#src/Libraries/ModerationNavigation';
import {useIsOpenPath} from '#src/Navigation/Split/useIsOpenPath';

interface ModerationReportGroupListItemProps {
  group: ReportContentGroup;
  showUnread?: boolean;
}

/**
 * One grouped report row, matching Swiftarr's open/closed reports list.
 * Relative time sits in the upper-right corner, with an unassigned-count badge below it.
 * Unhandled open reports are bold. In the list pane of a split view the row is highlighted while its content's moderate
 * screen is open beside it.
 */
export const ModerationReportGroupListItem = ({group, showUnread = false}: ModerationReportGroupListItemProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {getStatusLabel} = useModeration();
  const isNew = showUnread && !group.handledBy;
  const unhandledCount = group.reports.filter(report => !report.handledBy).length;
  const {theme} = useAppTheme();
  const path = getModerateScreenPath(group.reportType, group.reportedID);
  const isOpen = useIsOpenPath(path);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          ...(isOpen ? {backgroundColor: theme.colors.secondaryContainer} : undefined),
        },
        title: {
          ...(isNew ? commonStyles.bold : undefined),
        },
        description: {
          ...(isNew ? commonStyles.bold : undefined),
        },
        time: {
          ...(isNew ? commonStyles.bold : undefined),
        },
        rightContainer: {
          ...commonStyles.flexStart,
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
        },
        badge: {
          ...commonStyles.bold,
          ...commonStyles.paddingHorizontalSmall,
        },
      }),
    [commonStyles, isNew, isOpen, theme.colors.secondaryContainer],
  );

  const onPress = useCallback(() => openPath(path), [openPath, path]);

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(group.firstReport.creationTime)} style={styles.time} />
        {showUnread && unhandledCount > 0 && <AppBadge style={styles.badge}>{`${unhandledCount} unassigned`}</AppBadge>}
      </View>
    ),
    [group.firstReport.creationTime, showUnread, styles.badge, styles.rightContainer, styles.time, unhandledCount],
  );

  return (
    <ListItem
      title={`@${group.reportedUser.username}'s ${ReportTypeHelpers.getLabel(group.reportType)}`}
      titleStyle={styles.title}
      description={getStatusLabel(group)}
      descriptionNumberOfLines={2}
      descriptionStyle={styles.description}
      onPress={onPress}
      right={getRight}
      style={styles.item}
      accessibilityState={{selected: isOpen}}
    />
  );
};
