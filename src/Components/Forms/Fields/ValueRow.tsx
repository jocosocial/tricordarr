import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {FIELD_ROW_MIN_HEIGHT} from '#src/Components/Forms/Fields/FieldRow';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useGroupRowStacked, useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';

interface ValueRowProps {
  testID: string;
  label: string;
  /** The current value, as the user reads it. */
  value: string;
  onPress: () => void;
  onLongPress?: () => void;
  helperText?: string;
  /** Shown under the row when the value needs explaining. */
  noticeText?: string;
  errorText?: string;
  disabled?: boolean;
  /** Marks the value with a bell. Says why to a screen reader, and isn't shown. */
  alertText?: string;
  /** An icon after the value, such as the chevron of a menu. */
  icon?: string;
  /** Wraps the value, for a menu that hangs from it. */
  renderValue?: (value: ReactNode) => ReactNode;
}

/**
 * A row of a `RowGroup` that opens something to pick a value with: label and help on the left, the current value on
 * the right (below the label at large text sizes). Presentational only (no Formik).
 */
export const ValueRow = ({
  testID,
  label,
  value,
  onPress,
  onLongPress,
  helperText,
  noticeText,
  errorText,
  disabled = false,
  alertText,
  icon,
  renderValue = node => node,
}: ValueRowProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const groupRowStyle = useGroupRowStyle();
  const stacked = useGroupRowStacked();
  const hasNotes = !!(noticeText || errorText);

  const styles = useMemo(() => {
    return StyleSheet.create({
      row: {
        ...groupRowStyle,
        ...(stacked ? commonStyles.flexColumn : commonStyles.flexRow),
        ...(stacked ? commonStyles.alignItemsStart : commonStyles.alignItemsCenter),
        ...(stacked ? commonStyles.justifyCenter : commonStyles.justifySpaceBetween),
        ...(stacked ? undefined : commonStyles.gapSmall),
        minHeight: FIELD_ROW_MIN_HEIGHT,
        ...(hasNotes ? {paddingBottom: 0} : undefined),
      },
      label: {
        ...(stacked ? commonStyles.flexShrink : commonStyles.flex),
        minWidth: 0,
      },
      labelText: {
        ...commonStyles.fontSizeDefault,
        color: errorText ? theme.colors.error : disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground,
      },
      helperText: {
        ...commonStyles.fontSizeLabel,
        color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant,
      },
      // Holds a menu's anchor, which Paper wraps in a View of its own, so the shrink has to live out here.
      valueSlot: {
        ...commonStyles.flexShrink,
      },
      value: {
        ...commonStyles.flexRow,
        ...commonStyles.alignItemsCenter,
        ...(alertText ? {gap: 4} : undefined),
      },
      valueText: {
        ...commonStyles.fontSizeDefault,
        ...commonStyles.flexShrink,
        color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground,
        textAlign: stacked ? 'left' : 'right',
      },
      notes: {
        paddingHorizontal: groupRowStyle.paddingHorizontal,
        paddingBottom: groupRowStyle.paddingVertical,
      },
      errorText: {
        ...commonStyles.fontSizeLabel,
        color: theme.colors.error,
      },
    });
  }, [alertText, commonStyles, disabled, errorText, groupRowStyle, hasNotes, stacked, theme]);

  // One element to a screen reader, so its label has to carry everything the row shows. The notes stay outside it.
  return (
    <View>
      <TouchableRipple
        testID={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        accessibilityRole={'button'}
        accessibilityLabel={[label, value, alertText, helperText].filter(Boolean).join(', ')}>
        <View style={styles.row}>
          <View style={styles.label}>
            <Text style={styles.labelText}>{label}</Text>
            {helperText ? <Text style={styles.helperText}>{helperText}</Text> : null}
          </View>
          <View style={styles.valueSlot}>
            {renderValue(
              <View style={styles.value}>
                <Text style={styles.valueText}>{value}</Text>
                {alertText ? (
                  <AppIcon icon={AppIcons.notificationShow} color={theme.colors.error} small={true} />
                ) : null}
                {icon ? <AppIcon icon={icon} color={styles.valueText.color} /> : null}
              </View>,
            )}
          </View>
        </View>
      </TouchableRipple>
      {hasNotes ? (
        <View style={styles.notes}>
          {noticeText ? (
            <Text testID={`${testID}-notice`} style={styles.helperText}>
              {noticeText}
            </Text>
          ) : null}
          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
        </View>
      ) : null}
    </View>
  );
};
