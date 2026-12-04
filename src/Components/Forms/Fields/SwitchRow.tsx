import React from 'react';
import {StyleSheet, Switch, View} from 'react-native';
import {HelperText, Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface SwitchRowProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID: string;
  label: string;
  helperText?: string;
  icon?: string;
  disabled?: boolean;
}

/**
 * A labelled switch with optional helper text. Presentational only (no Formik), so settings screens that persist
 * to app config use it directly; only the switch is tappable. BooleanField binds it to a Formik field.
 */
export const SwitchRow = ({
  value,
  onValueChange,
  testID,
  label,
  helperText,
  icon,
  disabled = false,
}: SwitchRowProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const textColor = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground;

  const styles = StyleSheet.create({
    wrapper: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.justifySpaceBetween,
    },
    label: {
      ...commonStyles.flex,
      ...commonStyles.marginRight,
      color: textColor,
    },
    // Paper's HelperText pads 12 horizontally; zero it so the text lines up flush with the label.
    helperText: {
      color: textColor,
      paddingHorizontal: 0,
    },
  });

  return (
    <View>
      <View style={styles.wrapper}>
        <Text style={styles.label}>
          {icon && (
            // This is a bit hacky. I am not proud. View did weird aligning nonsense.
            <>
              <AppIcon size={styleDefaults.fontSize} icon={icon} color={textColor} />
              &nbsp;
            </>
          )}
          {label}
        </Text>
        <Switch
          testID={testID}
          accessibilityLabel={label}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
        />
      </View>
      {helperText && (
        <HelperText style={styles.helperText} type={'info'}>
          {helperText}
        </HelperText>
      )}
    </View>
  );
};
