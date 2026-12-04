import React from 'react';
import {type ColorValue, type StyleProp, View, type ViewStyle} from 'react-native';
import {Divider, Text} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface LabelDividerProps {
  label?: string;
  color?: ColorValue;
  wrapperStyle?: StyleProp<ViewStyle>;
  dividerColor?: ColorValue;
}

export const LabelDivider = ({label = 'New', color = undefined, wrapperStyle, dividerColor}: LabelDividerProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const styles = {
    wrapper: {
      // Changing these to Smalls for the ForumPostFlatList use case.
      ...commonStyles.marginTopSmall,
      ...commonStyles.marginBottomSmall,
    },
    container: {
      ...commonStyles.flexRow,
      ...commonStyles.justifyCenter,
    },
    divider: {
      backgroundColor: dividerColor ? dividerColor : theme.colors.error,
      ...commonStyles.fullWidth,
    },
    text: {
      color: color ? color : theme.colors.error,
    },
  };
  return (
    <View style={[styles.wrapper, wrapperStyle]}>
      <View style={styles.container}>
        <Divider horizontalInset={true} bold={true} style={styles.divider} />
      </View>
      <View style={styles.container}>
        <Text style={styles.text} variant={'labelMedium'}>
          {label}
        </Text>
      </View>
    </View>
  );
};
