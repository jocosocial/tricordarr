import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {DailyReportStatusBadge} from '#src/Components/Badges/DailyReportStatusBadge';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {formatDailyReportPeriod} from '#src/Libraries/DailyReport';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DailyReportListData} from '#src/Structs/DailyReportStructs';

interface DailyReportListItemProps {
  report: DailyReportListData;
}

/**
 * FlashList row for a daily report: title, reporting period and author, with its status badge on the right.
 */
const DailyReportListItemInternal = ({report}: DailyReportListItemProps) => {
  const navigation = useCommonStack();
  const {commonStyles} = useStyles();
  const {tzAtTime} = useTimeZone();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          ...commonStyles.background,
          ...commonStyles.paddingRightSmall,
        },
        text: {
          ...commonStyles.onBackground,
        },
        right: {
          ...commonStyles.marginLeftSmall,
          ...commonStyles.justifyCenter,
        },
      }),
    [commonStyles],
  );

  const onPress = useCallback(() => {
    navigation.push(CommonStackComponents.adminDailyReportScreen, {reportID: report.id});
  }, [navigation, report.id]);

  const getDescription = useCallback(
    () => (
      <View>
        <Text variant={'bodyMedium'} style={styles.text} selectable={false}>
          {formatDailyReportPeriod(report.windowStart, report.windowEnd, tzAtTime)}
        </Text>
        <Text variant={'bodyMedium'} style={styles.text} selectable={false}>
          By {report.author.username}
        </Text>
      </View>
    ),
    [report.author.username, report.windowEnd, report.windowStart, styles.text, tzAtTime],
  );

  const getRight = useCallback(
    () => (
      <View style={styles.right}>
        <DailyReportStatusBadge status={report.status} />
      </View>
    ),
    [report.status, styles.right],
  );

  return (
    <ListItem
      style={styles.item}
      title={report.title}
      titleStyle={styles.text}
      description={getDescription}
      onPress={onPress}
      right={getRight}
    />
  );
};

export const DailyReportListItem = memo(DailyReportListItemInternal);
