import React from 'react';
import {StyleSheet, Switch, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {HelperText} from '#src/Components/Text/HelperText';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

/** From this text scale up, on a compact width, the switch stacks under its label. */
const STACK_TEXT_SCALE = 1.5;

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
  const {scale} = useTextScale();
  const {widthClass} = useFormFactor();
  // A long label beside the switch leaves it a sliver at large text on a narrow screen, so the switch drops below it.
  const stacked = scale >= STACK_TEXT_SCALE && widthClass === 'compact';
  const textColor = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground;

  const styles = StyleSheet.create({
    wrapper: {
      ...(stacked ? commonStyles.flexColumn : commonStyles.flexRow),
      ...(stacked ? commonStyles.alignItemsStart : commonStyles.alignItemsCenter),
      ...commonStyles.justifySpaceBetween,
      ...(stacked ? commonStyles.gapSmall : {}),
    },
    label: {
      ...(stacked ? commonStyles.flexShrink : commonStyles.flex),
      ...(stacked ? {} : commonStyles.marginRight),
      minWidth: 0,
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
              <AppIcon size={styleDefaults.iconSizeSmall} icon={icon} color={textColor} />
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
