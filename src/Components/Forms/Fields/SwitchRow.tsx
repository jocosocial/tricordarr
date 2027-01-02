import React from 'react';
import {StyleSheet, Switch, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {SettingAnchor} from '#src/Components/Lists/SettingAnchor';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRenderedTextScale} from '#src/Context/Contexts/TextScaleContext';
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
 * to app config use it directly; only the switch is tappable. BooleanField binds it to a Formik field. It is a row of
 * a `RowGroup`: label and help on the left, the switch on the right.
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
  const scale = useRenderedTextScale();
  const {widthClass} = useFormFactor();
  const groupRowStyle = useGroupRowStyle();
  // A long label beside the switch leaves it a sliver at large text on a narrow screen, so the switch drops below it.
  const stacked = scale >= STACK_TEXT_SCALE && widthClass === 'compact';
  const textColor = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground;

  const styles = StyleSheet.create({
    row: {
      ...groupRowStyle,
      ...(stacked ? commonStyles.flexColumn : commonStyles.flexRow),
      ...(stacked ? commonStyles.alignItemsStart : commonStyles.alignItemsCenter),
      ...commonStyles.justifySpaceBetween,
      ...(stacked ? commonStyles.gapSmall : {}),
    },
    label: {
      ...(stacked ? commonStyles.flexShrink : commonStyles.flex),
      ...(stacked ? {} : commonStyles.marginRight),
      minWidth: 0,
    },
    labelText: {color: textColor},
    helperText: {
      ...commonStyles.fontSizeLabel,
      color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant,
    },
  });

  return (
    <SettingAnchor id={testID}>
      <View style={styles.row}>
        <View style={styles.label}>
          <Text style={styles.labelText}>
            {icon && (
              <>
                <AppIcon size={styleDefaults.iconSizeSmall} icon={icon} color={textColor} />
                &nbsp;
              </>
            )}
            {label}
          </Text>
          {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
        </View>
        <Switch
          testID={testID}
          accessibilityLabel={label}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
        />
      </View>
    </SettingAnchor>
  );
};
