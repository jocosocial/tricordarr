import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface TimeNoticeViewProps {
  icon: string;
  title?: string;
  message: string;
  backgroundColor: string;
  textColor: string;
  testID?: string;
}

/** A rounded, colored box with an icon and a few words, for the notices around the clocks on the time screen. */
export const TimeNoticeView = ({icon, title, message, backgroundColor, textColor, testID}: TimeNoticeViewProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        notice: {
          ...commonStyles.flexRow,
          ...commonStyles.roundedBorderCard,
          backgroundColor,
          padding: styleDefaults.marginSize / 2,
          gap: styleDefaults.marginSize / 2,
        },
        title: {...commonStyles.bold, color: textColor},
        message: {color: textColor},
      }),
    [backgroundColor, commonStyles, styleDefaults.marginSize, textColor],
  );
  return (
    <View style={styles.notice} testID={testID}>
      <AppIcon icon={icon} color={textColor} />
      <View style={commonStyles.flex}>
        {title ? (
          <Text variant={'titleMedium'} style={styles.title}>
            {title}
          </Text>
        ) : null}
        <Text variant={'bodyMedium'} style={styles.message}>
          {message}
        </Text>
      </View>
    </View>
  );
};
