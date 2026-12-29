import React from 'react';
import {ActivityIndicator, IconButton} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useKeyboardSubmitButton} from '#src/Hooks/Keyboard/useKeyboardSubmit';

interface SubmitIconButtonProps {
  onPress: () => void;
  icon?: IconSource;
  disabled?: boolean;
  submitting?: boolean;
  iconColor?: string;
  containerColor?: string;
  withPrivilegeColors?: boolean;
  testID: string;
  /** Cmd+Return on a hardware keyboard presses this button while a field of its form has focus. */
  keyboardSubmit?: boolean;
}

export const SubmitIconButton = ({
  onPress,
  icon = AppIcons.submit,
  disabled = false,
  submitting = false,
  iconColor,
  containerColor,
  withPrivilegeColors,
  testID,
  keyboardSubmit = false,
}: SubmitIconButtonProps) => {
  useKeyboardSubmitButton(keyboardSubmit, disabled || submitting, onPress);
  const {theme} = useAppTheme();
  const {styleDefaults} = useStyles();
  const {asPrivilegedUser} = useElevation();
  const buttonContainerColor = asPrivilegedUser ? theme.colors.errorContainer : theme.colors.twitarrNeutralButton;
  const buttonColor = asPrivilegedUser ? theme.colors.onErrorContainer : theme.colors.onTwitarrNeutralButton;

  const iconProp = submitting ? () => <ActivityIndicator /> : icon;

  return (
    <IconButton
      testID={testID}
      iconColor={iconColor ? iconColor : withPrivilegeColors ? buttonColor : undefined}
      containerColor={containerColor ? containerColor : withPrivilegeColors ? buttonContainerColor : undefined}
      onPress={onPress}
      size={styleDefaults.iconSize}
      icon={iconProp}
      disabled={disabled || submitting}
    />
  );
};
