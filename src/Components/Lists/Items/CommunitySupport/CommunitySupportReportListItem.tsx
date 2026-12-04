import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {CommunitySupportStatusBadge} from '#src/Components/Badges/CommunitySupportStatusBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {CommunitySupportReportListItemSwipeable} from '#src/Components/Swipeables/CommunitySupportReportListItemSwipeable';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {AppIcons} from '#src/Enums/Icons';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {CommunitySupportReportListData} from '#src/Structs/ControllerStructs';

interface CommunitySupportReportListItemProps {
  report: CommunitySupportReportListData;
}

/**
 * Row for a report in the Community Support queue: its "About - Location - When" title, who filed it
 * and when, and its status. Reports nobody has looked at yet are bold. Tapping opens the report.
 */
const CommunitySupportReportListItemInternal = ({report}: CommunitySupportReportListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const navigation = useCommonStack();
  const isNew = report.status === CommunitySupportReportStatus.new;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Opaque, so the swipe panel behind the row doesn't show through. ListItem spreads its props
        // after its own styles, so a style passed in replaces its right padding; restore it here.
        item: {
          backgroundColor: theme.colors.background,
          ...commonStyles.paddingRightSmall,
        },
        title: {
          ...(isNew ? commonStyles.bold : undefined),
        },
        rightContainer: {
          ...commonStyles.flexStart,
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
        },
        statusRow: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.gapSmall,
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles, isNew, theme.colors.background],
  );

  const onPress = useCallback(
    () => navigation.push(CommonStackComponents.communitySupportReportScreen, {reportID: report.id}),
    [navigation, report.id],
  );

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(report.createdAt)} />
        <View style={styles.statusRow}>
          {report.hasDiscussion ? <AppIcon icon={AppIcons.forum} /> : null}
          <CommunitySupportStatusBadge status={report.status} />
        </View>
      </View>
    ),
    [report.createdAt, report.hasDiscussion, report.status, styles.statusRow, styles.rightContainer],
  );

  return (
    <CommunitySupportReportListItemSwipeable key={report.id} report={report}>
      <ListItem
        testID={`communitySupportReport-${report.id}`}
        style={styles.item}
        title={report.title}
        titleStyle={styles.title}
        titleNumberOfLines={2}
        description={`Filed by ${getUserBylineString(report.author, false, true)}`}
        onPress={onPress}
        right={getRight}
      />
    </CommunitySupportReportListItemSwipeable>
  );
};

/**
 * Memoized row for a Community Support report, so list re-renders only touch rows that changed.
 */
export const CommunitySupportReportListItem = memo(CommunitySupportReportListItemInternal);
