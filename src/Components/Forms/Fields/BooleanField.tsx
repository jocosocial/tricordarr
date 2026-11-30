import {useField} from 'formik';
import React from 'react';
import {StyleProp, StyleSheet, Switch, View, ViewStyle} from 'react-native';
import {HelperText, Text, TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface BooleanFieldProps {
  onPress?: () => void;
  value?: boolean;
  name: string;
  testID: string;
  label: string;
  helperText?: string;
  icon?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export const BooleanField = ({
  name,
  testID,
  label,
  helperText,
  icon,
  onPress,
  value,
  style,
  disabled = false,
}: BooleanFieldProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const [field, , helpers] = useField<boolean>(name);
  const textColor = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground;

  const onPressDefault = () => {
    void helpers.setValue(!field.value);
  };

  const styles = StyleSheet.create({
    ripple: {
      alignSelf: 'stretch',
    },
    content: {
      width: '100%',
    },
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
    helperText: {
      color: textColor,
    },
  });

  return (
    <TouchableRipple
      testID={testID}
      style={[styles.ripple, style]}
      onPress={onPress || onPressDefault}
      disabled={disabled}>
      <View style={styles.content}>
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
            value={value === undefined ? field.value : value}
            onValueChange={onPress || onPressDefault}
            disabled={disabled}
          />
        </View>
        {helperText && (
          <HelperText style={styles.helperText} type={'info'}>
            {helperText}
          </HelperText>
        )}
      </View>
    </TouchableRipple>
  );
};
