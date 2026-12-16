import {useField, useFormikContext} from 'formik';
import React from 'react';
import {Keyboard, StyleSheet, View} from 'react-native';
import {Menu, Text, TextInput} from 'react-native-paper';

import type {TextFieldProps} from '#src/Components/Forms/Fields/TextField';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {HelperText} from '#src/Components/Text/HelperText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';

interface SuggestedTextFieldProps extends TextFieldProps {
  suggestions?: string[];
}

/**
 * This duplicates a lot of what is in TextField but without the duplicate wrappers
 * around value handling that were in conflict.
 *
 * Check out https://www.npmjs.com/package/@rnpp-packages/react-native-paper-formik
 * https://github.com/callstack/react-native-paper/issues/2305#issuecomment-778847694
 */
export const SuggestedTextField = ({
  name,
  testID,
  mode = 'outlined',
  multiline,
  numberOfLines,
  secureTextEntry,
  label,
  left,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  maxLength,
  suggestions = [],
  disabled,
  showErrorWithoutTouch = true,
}: SuggestedTextFieldProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {isSubmitting} = useFormikContext();
  const [field, meta, helpers] = useField<string>(name);
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();

  // Same rule as TextField. The suggestion menu and typing never mark this field touched, so
  // requiring `touched` hid errors that other fields show.
  const shouldShowError = showErrorWithoutTouch ? !!meta.error : !!meta.error && meta.touched;

  const styles = StyleSheet.create({
    outline: {
      borderColor: shouldShowError ? theme.colors.error : theme.colors.onBackground,
    },
    errorText: {
      paddingHorizontal: 0,
    },
    headerContainer: {
      ...commonStyles.paddingVerticalSmall,
      ...commonStyles.onMenu,
      ...commonStyles.paddingHorizontalSmall,
    },
  });

  const onValueChange = async (newValue: string) => {
    closeMenu();
    await helpers.setValue(newValue);
  };

  const toggleMenu = () => {
    // Dismiss keyboard when toggling menu
    Keyboard.dismiss();
    if (visible) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  const headerComponent = () => (
    <View style={styles.headerContainer}>
      <Text variant={'labelSmall'}>These are just suggestions. You can{'\n'}put anything you want.</Text>
    </View>
  );

  // Always show suggestions icon - TextInput.Icon must be direct child of TextInput
  // If right prop is provided, it will be overridden by the suggestions icon
  const suggestionsIcon = <TextInput.Icon icon={AppIcons.menu} onPress={toggleMenu} />;

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      onScroll={() => Keyboard.dismiss()}
      header={headerComponent}
      anchor={
        <View>
          <TextInput
            testID={testID}
            mode={mode}
            multiline={multiline}
            numberOfLines={numberOfLines}
            secureTextEntry={secureTextEntry}
            label={label}
            error={shouldShowError}
            left={left}
            right={suggestionsIcon}
            inputMode={inputMode}
            autoCapitalize={autoCapitalize}
            autoCorrect={autoCorrect}
            spellCheck={spellCheck}
            maxLength={maxLength}
            onChangeText={onValueChange}
            value={field.value}
            disabled={disabled || isSubmitting}
            outlineStyle={styles.outline}
          />
          {shouldShowError && (
            <HelperText style={styles.errorText} type={'error'}>
              {meta.error}
            </HelperText>
          )}
        </View>
      }>
      {suggestions.map((suggestion, index) => {
        return <Menu.Item key={index} title={suggestion} onPress={() => onValueChange(suggestion)} />;
      })}
    </AppMenu>
  );
};
