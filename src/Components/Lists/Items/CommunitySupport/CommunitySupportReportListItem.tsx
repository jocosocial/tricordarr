import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Chip} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {CommunitySupportReportListData} from '#src/Structs/ControllerStructs';

interface CommunitySupportReportListItemProps {
  report: CommunitySupportReportListData;
}

/**
 * Row for a report in the Community Support queue: its "About - Location - When" title, who filed it
 * and when, and its status. Reports nobody has looked at yet are bold. Tapping opens the report.
 */
const CommunitySupportReportListItemInternal = ({report}: CommunitySupportReportListItemProps) => {
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();
  const isNew = report.status === CommunitySupportReportStatus.new;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...(isNew ? commonStyles.bold : undefined),
        },
        rightContainer: {
          ...commonStyles.flexStart,
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
        },
        chip: {
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles, isNew],
  );

  const onPress = useCallback(
    () => navigation.push(CommonStackComponents.communitySupportReportScreen, {reportID: report.id}),
    [navigation, report.id],
  );

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(report.createdAt)} />
        <Chip compact={true} style={styles.chip}>
          {report.hasDiscussion ? `${report.statusLabel} · Discussion` : report.statusLabel}
        </Chip>
      </View>
    ),
    [report.createdAt, report.hasDiscussion, report.statusLabel, styles.chip, styles.rightContainer],
  );

  return (
    <ListItem
      testID={`communitySupportReport-${report.id}`}
      title={report.title}
      titleStyle={styles.title}
      titleNumberOfLines={2}
      description={`Filed by ${getUserBylineString(report.author, false, true)}`}
      onPress={onPress}
      right={getRight}
    />
  );
};

/**
 * Memoized row for a Community Support report, so list re-renders only touch rows that changed.
 */
export const CommunitySupportReportListItem = memo(CommunitySupportReportListItemInternal);
