import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import type {MD3TypescaleKey} from 'react-native-paper/src/types';

import {useStyles} from '#src/Context/Contexts/StyleContext';

interface ListTitleViewProps {
  title?: string;
  subtitle?: string;
  subtitleVariant?: keyof typeof MD3TypescaleKey;
  icon?: React.ReactNode;
  /** Centered names what the whole screen shows. Left is for a heading over one of several sections, in line with its rows. */
  align?: 'center' | 'left';
}

// @TODO dedupe with BaseWarningView
/**
 * The band that says what is on the screen, since the navigation header's title never does. Also the heading of a section
 * in a list.
 */
export const ListTitleView = ({
  title,
  subtitle,
  subtitleVariant = 'bodySmall',
  icon,
  align = 'center',
}: ListTitleViewProps) => {
  const {commonStyles} = useStyles();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.flexRow,
          ...commonStyles.paddingVerticalSmall,
          ...(align === 'left' ? commonStyles.paddingHorizontalSmall : commonStyles.paddingHorizontal),
          ...commonStyles.surfaceVariant,
        },
        innerContainer: {
          ...commonStyles.alignItemsCenter,
          ...commonStyles.flex,
        },
        titleRow: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          justifyContent: align === 'left' ? 'flex-start' : 'center',
          ...commonStyles.fullWidth,
          ...commonStyles.gapSmall,
        },
        title: {
          flexShrink: 1,
        },
        titleText: {
          ...commonStyles.bold,
          textAlign: align,
          ...commonStyles.fullWidth,
        },
        text: {
          ...commonStyles.onBackground,
          textAlign: align,
          ...commonStyles.fullWidth,
        },
      }),
    [align, commonStyles],
  );

  if (!title) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        {icon ? (
          <View style={styles.titleRow}>
            <View style={styles.title}>
              <Text style={styles.titleText}>{title}</Text>
            </View>
            {icon}
          </View>
        ) : (
          <Text style={styles.titleText}>{title}</Text>
        )}
        {subtitle && (
          <Text style={styles.text} variant={subtitleVariant}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
};
