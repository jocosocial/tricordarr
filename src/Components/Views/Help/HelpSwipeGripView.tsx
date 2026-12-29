import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {SwipeGrip} from '#src/Components/Swipeables/SwipeGrip';
import {useStyles} from '#src/Context/Contexts/StyleContext';

/** A picture of a list row that can be swiped from either side, as a row of a help chapter. */
export const HelpSwipeGripView = () => {
  const {commonStyles} = useStyles();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // The side padding of a list row, which is the room the grips sit in.
        row: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
        },
        title: commonStyles.bold,
      }),
    [commonStyles],
  );

  return (
    <View style={styles.row}>
      <Text variant={'bodyLarge'} style={styles.title}>
        Example list item
      </Text>
      <Text variant={'bodyMedium'}>This one can be swiped from either side</Text>
      <SwipeGrip side={'left'} />
      <SwipeGrip side={'right'} />
    </View>
  );
};
