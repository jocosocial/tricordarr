import React from 'react';
import {type ColorValue, type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {Divider, Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface LabelDividerProps {
  label?: string;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

export const TimeDivider = ({label = '', style}: LabelDividerProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const styles = StyleSheet.create({
    wrapper: {
      ...commonStyles.flexRow,
      ...commonStyles.paddingVerticalSmall,
      ...commonStyles.alignItemsCenter,
    },
    container: {
      ...commonStyles.flexRow,
      ...commonStyles.justifyCenter,
    },
    divider: {
      // This used to be commonStyles.fullWidth. I don't know why I did that and not flex: 1
      // which was commented out. Flex works with the EventFlatList.
      flex: 1,
      backgroundColor: theme.colors.onBackground,
    },
    text: {
      ...commonStyles.bold,
    },
    textWrapper: {
      ...commonStyles.marginRightSmall,
    },
  });
  return (
    <View style={[styles.wrapper, style]}>
      <View style={label ? styles.textWrapper : undefined}>
        <Text style={styles.text} variant={'bodyLarge'}>
          {label}
        </Text>
      </View>
      <Divider horizontalInset={false} bold={true} style={styles.divider} />
    </View>
  );
};
