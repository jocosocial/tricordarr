import React from 'react';
import {type StyleProp, View, type ViewStyle} from 'react-native';
import {ActivityIndicator, Button} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useKeyboardSubmitButton} from '#src/Hooks/Keyboard/useKeyboardSubmit';

interface PrimaryActionButtonProps {
  buttonText: string;
  onPress: () => void;
  buttonColor?: string;
  textColor?: string;
  disabled?: boolean;
  mode?: 'text' | 'outlined' | 'contained' | 'elevated' | 'contained-tonal';
  style?: StyleProp<ViewStyle>;
  isLoading?: boolean;
  viewStyle?: StyleProp<ViewStyle>;
  icon?: IconSource;
  testID: string;
  /** What a screen reader says instead of the text, for one of several buttons with the same text. */
  accessibilityLabel?: string;
  /** Narrower padding around the text, for buttons side by side. */
  compact?: boolean;
  /** Cmd+Return on a hardware keyboard presses this button while a field of its form has focus. */
  keyboardSubmit?: boolean;
}

/**
 * Stylized "main" button for general use.
 */
export const PrimaryActionButton = ({
  buttonText = 'Save',
  onPress,
  buttonColor = undefined,
  textColor = undefined,
  disabled = false,
  mode = 'contained',
  style = {},
  isLoading = false,
  viewStyle,
  icon,
  testID,
  accessibilityLabel,
  compact,
  keyboardSubmit = false,
}: PrimaryActionButtonProps) => {
  const {theme} = useAppTheme();
  useKeyboardSubmitButton(keyboardSubmit, disabled || isLoading, onPress);

  const buttonStyle = {
    borderWidth: mode === 'contained' ? 0 : 1,
  };

  const getLoadingIcon = () => <ActivityIndicator />;

  return (
    <View style={viewStyle}>
      <Button
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        buttonColor={mode === 'contained' ? buttonColor || theme.colors.twitarrPositiveButton : buttonColor}
        textColor={textColor || theme.colors.constantWhite}
        style={[buttonStyle, style]}
        mode={mode}
        compact={compact}
        onPress={onPress}
        icon={isLoading ? getLoadingIcon : icon}
        // isLoading always implies disabled. A button that spins but still accepts taps
        // produces duplicate submissions on a laggy network. See #533.
        disabled={disabled || isLoading}>
        {buttonText}
      </Button>
    </View>
  );
};
