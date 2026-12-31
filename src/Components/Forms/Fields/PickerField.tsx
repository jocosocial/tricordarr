import {useField, useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Text, TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {SettingAnchor} from '#src/Components/Lists/SettingAnchor';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {HelperText} from '#src/Components/Text/HelperText';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('PickerField.tsx');

/** From this text scale up, a row's current value drops below its label. */
const STACK_TEXT_SCALE = 1.3;

interface PickerFieldProps<TData> {
  name: string;
  testID: string;
  label: string;
  value: TData | undefined;
  choices: TData[];
  getTitle: (value: TData | undefined) => string;
  addUndefinedOption?: boolean;
  onSelect?: (value: TData | undefined) => void;
  anchorButtonMode?: 'text' | 'outlined' | 'contained' | 'elevated' | 'contained-tonal';
  helperText?: string;
  disabled?: boolean;
}

/**
 * A choice from a menu, bound to a Formik field. Inside a `RowGroup` it is a row: label and help on the left, the
 * current value on the right (below the label at large text sizes).
 */
// https://www.freecodecamp.org/news/typescript-generics-with-functional-react-components/
export const PickerField = <TData,>({
  name,
  testID,
  label,
  value,
  choices,
  getTitle,
  addUndefinedOption = false,
  onSelect,
  anchorButtonMode = 'outlined',
  helperText,
  disabled,
}: PickerFieldProps<TData>) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {setFieldValue, isSubmitting} = useFormikContext();
  const inGroup = useInsideRowGroup();
  const groupRowStyle = useGroupRowStyle();
  // The size text actually renders at: the chosen scale, or the device's at Default.
  const {scale: chosenScale, followsDevice, deviceScale} = useTextScale();
  const scale = followsDevice ? deviceScale : chosenScale;
  const stacked = scale >= STACK_TEXT_SCALE;
  const [_, meta] = useField<TData>(name);
  const isFieldDisabled = disabled || isSubmitting;
  const textColor = meta.error
    ? theme.colors.error
    : isFieldDisabled
      ? theme.colors.onSurfaceDisabled
      : theme.colors.onBackground;

  const handleSelect = (newValue: TData | undefined) => {
    logger.debug('Selecting value', newValue);
    void setFieldValue(name, newValue);
    closeMenu();
    if (onSelect) {
      onSelect(newValue);
    }
  };

  const styles = StyleSheet.create({
    button: {
      ...commonStyles.roundedBorder,
      ...commonStyles.flex,
      minHeight: 48,
      borderColor: meta.error ? theme.colors.error : theme.colors.onBackground,
    },
    text: {
      fontSize: styleDefaults.fontSize,
      fontWeight: 'normal',
      ...commonStyles.fontFamilyNormal,
      // minHeight on the button owns the height; Paper's default vertical label margin would only pad it.
      marginVertical: 0,
      ...(anchorButtonMode === 'outlined' ? {marginHorizontal: 14} : commonStyles.marginHorizontalSmall),
      color: textColor,
    },
    content: {
      ...commonStyles.flexRow,
      ...commonStyles.flex,
      minHeight: 48,
      justifyContent: 'flex-start',
    },
    // Paper's HelperText pads 12 horizontally; zero it so the text lines up flush with the button edge, since
    // FormView already owns the horizontal inset.
    helperText: {
      color: theme.colors.onBackground,
      paddingHorizontal: 0,
    },
    errorText: {
      paddingHorizontal: 0,
    },
    groupRow: {
      ...groupRowStyle,
      ...(stacked ? commonStyles.flexColumn : commonStyles.flexRow),
      ...(stacked ? commonStyles.alignItemsStart : commonStyles.alignItemsCenter),
      ...commonStyles.justifySpaceBetween,
      ...commonStyles.gapSmall,
    },
    groupLabel: {
      ...(stacked ? commonStyles.flexShrink : commonStyles.flex),
      minWidth: 0,
    },
    groupLabelText: {
      color: textColor,
    },
    groupHelp: {
      ...commonStyles.fontSizeLabel,
      color: isFieldDisabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant,
    },
    // Holds the menu's anchor, which Paper wraps in a View of its own, so the shrink has to live out here.
    groupValueSlot: {
      ...commonStyles.flexShrink,
    },
    groupValue: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    groupValueText: {
      ...commonStyles.bold,
      ...commonStyles.flexShrink,
      color: isFieldDisabled ? theme.colors.onSurfaceDisabled : meta.error ? theme.colors.error : theme.colors.primary,
    },
  });

  // AppMenu caps the height and scrolls (a raw Paper Menu clips long lists), opens with the
  // current value in view, and bridges portal contexts itself. Paper lines the menu up with the
  // edges of its anchor, so the anchor is the control the menu belongs beside.
  const renderMenu = (anchor: React.ReactNode, anchorPosition?: 'top' | 'bottom') => (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={anchor} anchorPosition={anchorPosition}>
      {choices.map((item, index) => (
        <SelectableMenuItem
          key={index}
          title={getTitle(item)}
          selected={item === value}
          onPress={() => handleSelect(item)}
        />
      ))}
      {addUndefinedOption && (
        <SelectableMenuItem title={'None'} selected={value === undefined} onPress={() => handleSelect(undefined)} />
      )}
    </AppMenu>
  );

  // The whole row opens the menu, but the menu hangs from the value rather than from the row.
  if (inGroup) {
    return (
      <SettingAnchor id={testID}>
        <TouchableRipple testID={testID} onPress={openMenu} disabled={isFieldDisabled} accessibilityLabel={label}>
          <View>
            <View style={styles.groupRow}>
              <View style={styles.groupLabel}>
                <Text style={styles.groupLabelText}>{label}</Text>
                {helperText ? <Text style={styles.groupHelp}>{helperText}</Text> : null}
              </View>
              <View style={styles.groupValueSlot}>
                {renderMenu(
                  <View style={styles.groupValue}>
                    <Text style={styles.groupValueText}>{getTitle(value)}</Text>
                    <AppIcon icon={AppIcons.chevronDown} color={styles.groupValueText.color} />
                  </View>,
                  'bottom',
                )}
              </View>
            </View>
            {meta.error ? (
              <HelperText style={styles.errorText} type={'error'}>
                {meta.error}
              </HelperText>
            ) : null}
          </View>
        </TouchableRipple>
      </SettingAnchor>
    );
  }

  return renderMenu(
    <View>
      <Button
        testID={testID}
        buttonColor={theme.colors.background}
        textColor={textColor}
        labelStyle={styles.text}
        contentStyle={styles.content}
        style={styles.button}
        onPress={openMenu}
        disabled={isFieldDisabled}
        mode={anchorButtonMode}>
        {label} ({getTitle(value)})
      </Button>
      {helperText && (
        <HelperText style={styles.helperText} type={'info'}>
          {helperText}
        </HelperText>
      )}
      {meta.error && (
        <HelperText style={styles.errorText} type={'error'}>
          {meta.error}
        </HelperText>
      )}
    </View>,
  );
};
