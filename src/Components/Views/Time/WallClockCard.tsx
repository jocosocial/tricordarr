import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {WallClockFace} from '#src/Components/Views/Time/WallClockFace';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {ClockReading} from '#src/Libraries/Time/TimeComparison';

interface WallClockCardProps {
  title: string;
  /** Whose time this is, in plain words. */
  caption: string;
  reading: ClockReading;
  rimColor: string;
  /** Share a row with another card, instead of taking the height of its own content in a stack. */
  sharesRow: boolean;
  testID?: string;
}

/** A box with a wall clock in it: whose time it is, the clock, and the same time in words with its offset and date. */
export const WallClockCard = ({title, caption, reading, rimColor, sharesRow, testID}: WallClockCardProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          ...commonStyles.roundedBorderCard,
          ...(sharesRow ? commonStyles.flex : undefined),
          minWidth: 0,
          borderWidth: 1,
          borderColor: theme.colors.outlineVariant,
          backgroundColor: theme.colors.background,
          padding: styleDefaults.marginSize / 2,
          gap: styleDefaults.marginSize / 2,
          alignItems: 'center',
        },
        words: {alignItems: 'center'},
        title: {...commonStyles.bold, textAlign: 'center'},
        text: {textAlign: 'center'},
        time: {...commonStyles.bold, textAlign: 'center', fontVariant: ['tabular-nums']},
        offset: {...commonStyles.bold, textAlign: 'center', color: theme.colors.primary},
      }),
    [commonStyles, sharesRow, styleDefaults.marginSize, theme.colors],
  );

  return (
    <View
      style={styles.card}
      testID={testID}
      accessible={true}
      accessibilityLabel={`${title}, ${caption}: ${reading.time}, ${reading.offset}, ${reading.date}`}>
      <View style={styles.words}>
        <Text variant={'titleMedium'} style={styles.title}>
          {title}
        </Text>
        <Text variant={'bodySmall'} style={styles.text}>
          {caption}
        </Text>
      </View>
      <WallClockFace
        hours={reading.hours}
        minutes={reading.minutes}
        seconds={reading.seconds}
        rimColor={rimColor}
        width={sharesRow ? '85%' : '50%'}
      />
      <View style={styles.words}>
        <Text variant={'headlineSmall'} style={styles.time}>
          {reading.time}
        </Text>
        <Text variant={'titleMedium'} style={styles.offset}>
          {reading.offset}
        </Text>
        <Text variant={'bodySmall'} style={styles.text}>
          {reading.date}
        </Text>
      </View>
    </View>
  );
};
