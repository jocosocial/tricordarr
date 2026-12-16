import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ScheduleLogStatusBadge} from '#src/Components/Badges/ScheduleLogStatusBadge';
import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {EventUpdateLogData} from '#src/Structs/AdminControllerStructs';

interface ScheduleLogListItemProps {
  entry: EventUpdateLogData;
}

/**
 * One schedule update log entry: whether it was automatic or manual and how many changes it made, with a
 * success or failure pill and any error underneath, and how long ago it ran on the right. Tapping opens what it
 * changed.
 */
const ScheduleLogListItemInternal = ({entry}: ScheduleLogListItemProps) => {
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
        error: {
          ...commonStyles.marginTopSmall,
          ...commonStyles.onSurfaceVariant,
        },
      }),
    [commonStyles],
  );

  const getDescription = useCallback(
    () => (
      <View>
        <ScheduleLogStatusBadge failed={!!entry.error} />
        {entry.error ? <Text style={styles.error}>{entry.error}</Text> : null}
      </View>
    ),
    [entry.error, styles.error],
  );

  const onPress = useCallback(
    () => navigation.push(CommonStackComponents.adminScheduleLogScreen, {logID: entry.entryID}),
    [navigation, entry.entryID],
  );

  const getRight = useCallback(
    () => (
      <View style={styles.rightContainer}>
        <RelativeTimeTag date={new Date(entry.timestamp)} />
      </View>
    ),
    [entry.timestamp, styles.rightContainer],
  );

  return (
    <ListItem
      testID={`scheduleLog-${entry.entryID}`}
      title={`${entry.automaticUpdate ? 'Automatic' : 'Manual'} · ${entry.changeCount} changes`}
      description={getDescription}
      onPress={onPress}
      right={getRight}
    />
  );
};

/**
 * Memoized schedule log row, so list re-renders only touch rows that changed.
 */
export const ScheduleLogListItem = memo(ScheduleLogListItemInternal);
