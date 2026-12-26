import React from 'react';
import {StyleSheet, type ViewStyle} from 'react-native';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {bottomSheetItemWidth} from '#src/Components/Sheets/AppBottomSheet';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

const styles = StyleSheet.create({
  button: {
    width: bottomSheetItemWidth,
  },
});

interface AppBottomSheetButtonProps {
  buttonText: string;
  onPress: () => void;
  /** Omit for a text-only button. */
  icon?: IconSource;
  testID: string;
  disabled?: boolean;
  isLoading?: boolean;
  /** Overrides the default neutral (blue) background. */
  buttonColor?: string;
  /** Overrides the text and icon color; pair with `buttonColor`. */
  textColor?: string;
  /** Replaces the full-row width, for buttons side by side. */
  viewStyle?: ViewStyle;
  /** Narrower padding around the text, for buttons side by side. */
  compact?: boolean;
}

/**
 * Action button for an AppBottomSheet, sized and colored to match the other rows.
 */
export const AppBottomSheetButton = ({
  buttonText,
  onPress,
  icon,
  testID,
  disabled,
  isLoading,
  buttonColor,
  textColor,
  viewStyle = styles.button,
  compact,
}: AppBottomSheetButtonProps) => {
  const {theme} = useAppTheme();

  return (
    <PrimaryActionButton
      buttonText={buttonText}
      onPress={onPress}
      buttonColor={buttonColor ?? theme.colors.twitarrNeutralButton}
      textColor={textColor}
      icon={icon}
      testID={testID}
      viewStyle={viewStyle}
      compact={compact}
      disabled={disabled}
      isLoading={isLoading}
    />
  );
};
