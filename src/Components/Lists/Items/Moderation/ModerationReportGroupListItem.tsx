import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Badge} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useModeration} from '#src/Context/Contexts/ModerationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {ReportType} from '#src/Enums/ReportType';
import {ReportTypeHelpers} from '#src/Helpers/Enums/ReportTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {ReportContentGroup} from '#src/Libraries/Moderation/ReportContentGroup';
import {pushModerateScreen} from '#src/Libraries/ModerationNavigation';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

interface ModerationReportGroupListItemProps {
  group: ReportContentGroup;
  showUnread?: boolean;
}

/**
 * One grouped report row, matching Swiftarr's open/closed reports list.
 * Relative time sits in the upper-right corner, with an unassigned-count badge below it.
 * Unhandled open reports are bold.
 */
export const ModerationReportGroupListItem = ({group, showUnread = false}: ModerationReportGroupListItemProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {getStatusLabel} = useModeration();
  const isNew = showUnread && !group.handledBy;
  const unhandledCount = group.reports.filter(report => !report.handledBy).length;

  const styles = useMemo(
    () =>
      StyleSheet.create({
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
    [commonStyles, isNew],
  );

  const onPress = useCallback(() => {
    if (group.reportType === ReportType.userProfile) {
      openPath(AppPaths.moderateProfile(group.reportedID));
      return;
    }
    pushModerateScreen(navigation, group.reportType, group.reportedID);
  }, [group.reportType, group.reportedID, navigation, openPath]);

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(group.firstReport.creationTime)} style={styles.time} />
        {showUnread && unhandledCount > 0 && <Badge style={styles.badge}>{`${unhandledCount} unassigned`}</Badge>}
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
    />
  );
};
