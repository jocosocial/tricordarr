import React, {type PropsWithChildren, type ReactNode, useEffect, useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {useGroupRowStacked, useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {useRowHighlight} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

/** The least height of a row that opens or edits something when tapped. */
export const FIELD_ROW_MIN_HEIGHT = 48;

interface FieldRowProps extends PropsWithChildren {
  label?: string;
  /** Names the label, so an input can say on Android that it is labelled by it. */
  labelNativeID?: string;
  helperText?: string;
  /** Shown inside the row, whose label turns the error color with it. */
  errorText?: string;
  /** Put the control on the right of its label. It drops below at large text sizes. */
  inline?: boolean;
  /** The control has the keyboard. */
  focused?: boolean;
  disabled?: boolean;
  /** A button at the end of the row, such as one that reveals a password. */
  right?: ReactNode;
  /** What a tap beside the control does, such as focusing it. */
  onPress?: () => void;
}

/**
 * The frame of a form field that is a row of a `RowGroup`: a small label above the control, or beside it when `inline`,
 * with the help and error text inside the row. The control is the children.
 */
export const FieldRow = ({
  label,
  labelNativeID,
  helperText,
  errorText,
  inline = false,
  focused = false,
  disabled = false,
  right,
  onPress,
  children,
}: FieldRowProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const groupRowStyle = useGroupRowStyle();
  const stacked = useGroupRowStacked();
  const highlightRow = useRowHighlight();
  const isBeside = inline && !stacked;

  useEffect(() => {
    if (focused && highlightRow) {
      highlightRow(true);
      return () => highlightRow(false);
    }
  }, [focused, highlightRow]);

  const styles = useMemo(() => {
    const restingColor = inline ? theme.colors.onBackground : theme.colors.onSurfaceVariant;
    const labelColor = errorText
      ? theme.colors.error
      : disabled
        ? theme.colors.onSurfaceDisabled
        : focused
          ? theme.colors.primary
          : restingColor;
    return StyleSheet.create({
      row: {
        ...groupRowStyle,
        minHeight: FIELD_ROW_MIN_HEIGHT,
        justifyContent: 'center',
        ...(focused ? {backgroundColor: theme.colors.elevation.level2} : undefined),
      },
      content: {
        ...commonStyles.flexRow,
        ...commonStyles.alignItemsCenter,
        ...commonStyles.gapSmall,
      },
      main: {
        ...commonStyles.flex,
        minWidth: 0,
      },
      label: {
        ...(inline ? commonStyles.fontSizeDefault : commonStyles.fontSizeLabel),
        ...(focused ? commonStyles.bold : undefined),
        color: labelColor,
      },
      helperText: {
        ...commonStyles.fontSizeLabel,
        color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant,
      },
      errorText: {
        ...commonStyles.fontSizeLabel,
        color: theme.colors.error,
      },
    });
  }, [commonStyles, disabled, errorText, focused, groupRowStyle, inline, theme]);

  const labelText = label ? (
    <Text nativeID={labelNativeID} style={styles.label}>
      {label}
    </Text>
  ) : null;
  const help = helperText ? <Text style={styles.helperText}>{helperText}</Text> : null;

  // Not accessible itself: a screen reader has to reach the control and its text one by one.
  return (
    <Pressable
      accessible={false}
      focusable={false}
      onPress={onPress}
      disabled={!onPress || disabled}
      style={styles.row}>
      <View style={styles.content}>
        <View style={styles.main}>
          {labelText}
          {isBeside ? help : children}
        </View>
        {isBeside ? children : null}
        {right}
      </View>
      {isBeside ? null : help}
      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
    </Pressable>
  );
};
