import React from 'react';
import {StyleSheet, Switch, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {SettingAnchor} from '#src/Components/Lists/SettingAnchor';
import {HelperText} from '#src/Components/Text/HelperText';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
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
 *
 * Inside a `RowGroup` it is a row of its own: label and help on the left, the switch on the right.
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
  // The size text actually renders at: the chosen scale, or the device's at Default.
  const {scale: chosenScale, followsDevice, deviceScale} = useTextScale();
  const scale = followsDevice ? deviceScale : chosenScale;
  const {widthClass} = useFormFactor();
  const inGroup = useInsideRowGroup();
  const groupRowStyle = useGroupRowStyle();
  // A long label beside the switch leaves it a sliver at large text on a narrow screen, so the switch drops below it.
  const stacked = scale >= STACK_TEXT_SCALE && widthClass === 'compact';
  const textColor = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground;

  const wrapperStyle = {
    ...(stacked ? commonStyles.flexColumn : commonStyles.flexRow),
    ...(stacked ? commonStyles.alignItemsStart : commonStyles.alignItemsCenter),
    ...commonStyles.justifySpaceBetween,
    ...(stacked ? commonStyles.gapSmall : {}),
  };

  const styles = StyleSheet.create({
    wrapper: wrapperStyle,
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
    groupRow: {...groupRowStyle, ...wrapperStyle},
    groupLabel: {color: textColor},
    groupHelp: {
      ...commonStyles.fontSizeLabel,
      color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant,
    },
  });

  if (inGroup) {
    return (
      <SettingAnchor id={testID}>
        <View style={styles.groupRow}>
          <View style={styles.label}>
            <Text style={styles.groupLabel}>
              {icon && (
                <>
                  <AppIcon size={styleDefaults.iconSizeSmall} icon={icon} color={textColor} />
                  &nbsp;
                </>
              )}
              {label}
            </Text>
            {helperText ? <Text style={styles.groupHelp}>{helperText}</Text> : null}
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
  }

  return (
    <SettingAnchor id={testID}>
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
    </SettingAnchor>
  );
};
