import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {getUserBylineString} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {CommunitySupportActionData} from '#src/Structs/ControllerStructs';

interface CommunitySupportActionListItemProps {
  action: CommunitySupportActionData;
  /** Open the action's report when the row is tapped. Off in a report's own timeline. */
  openReportOnPress?: boolean;
}

/**
 * One entry of the Community Support log: what was done, the status change it made if any, who did
 * it, and any note. In the team-wide log, tapping a row opens the report it was done to.
 */
const CommunitySupportActionListItemInternal = ({action, openReportOnPress}: CommunitySupportActionListItemProps) => {
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        rightContainer: {
          ...commonStyles.flexStart,
          ...commonStyles.verticalContainer,
          ...commonStyles.alignItemsEnd,
        },
      }),
    [commonStyles],
  );

  const reportID = action.reportID;
  const onPress = useCallback(() => {
    if (reportID) {
      navigation.push(CommonStackComponents.communitySupportReportScreen, {reportID});
    }
  }, [navigation, reportID]);

  const title =
    action.oldStatus && action.newStatus
      ? `${action.actionLabel}: ${CommunitySupportReportStatusHelpers.getLabel(action.oldStatus)} → ${CommunitySupportReportStatusHelpers.getLabel(action.newStatus)}`
      : action.actionLabel;
  const description = [`By ${getUserBylineString(action.actor, false, true)}`, action.note].filter(Boolean).join('\n');

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(action.createdAt)} />
      </View>
    ),
    [action.createdAt, styles.rightContainer],
  );

  return (
    <ListItem
      testID={`communitySupportAction-${action.id}`}
      title={title}
      titleNumberOfLines={2}
      description={description}
      descriptionNumberOfLines={6}
      onPress={openReportOnPress && reportID ? onPress : undefined}
      right={getRight}
    />
  );
};

/**
 * Memoized row for a Community Support action, so list re-renders only touch rows that changed.
 */
export const CommunitySupportActionListItem = memo(CommunitySupportActionListItemInternal);
