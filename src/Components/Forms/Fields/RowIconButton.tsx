import React from 'react';
import {StyleSheet} from 'react-native';
import {IconButton} from 'react-native-paper';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface RowIconButtonProps {
  testID: string;
  icon: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

// The button's own touch area already reaches past the icon, so margins would only make the row taller.
const styles = StyleSheet.create({button: {margin: 0}});

/** A button at the end of a form row, such as one that reveals a password. */
export const RowIconButton = ({testID, icon, accessibilityLabel, onPress, disabled}: RowIconButtonProps) => {
  const {theme} = useAppTheme();
  return (
    <IconButton
      testID={testID}
      icon={icon}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      iconColor={theme.colors.onSurfaceVariant}
      style={styles.button}
    />
  );
};
