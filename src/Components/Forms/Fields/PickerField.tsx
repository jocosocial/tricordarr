import {useField, useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {HelperText} from '#src/Components/Text/HelperText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('PickerField.tsx');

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
  });

  // AppMenu caps the height and scrolls (a raw Paper Menu clips long lists), opens with the
  // current value in view, and bridges portal contexts itself.
  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={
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
        </View>
      }>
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
};
