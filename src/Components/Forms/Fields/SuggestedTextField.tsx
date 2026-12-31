import {useField, useFormikContext} from 'formik';
import React from 'react';
import {Keyboard, StyleSheet, View} from 'react-native';
import {Menu, Text} from 'react-native-paper';

import {RowIconButton} from '#src/Components/Forms/Fields/RowIconButton';
import type {TextFieldProps} from '#src/Components/Forms/Fields/TextField';
import {TextInputRow} from '#src/Components/Forms/Fields/TextInputRow';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useFieldFeedback} from '#src/Hooks/Forms/useFieldFeedback';
import {useMenu} from '#src/Hooks/Menu/useMenu';

interface SuggestedTextFieldProps extends Omit<TextFieldProps, 'right'> {
  suggestions?: string[];
}

/**
 * A text field with a menu of suggestions, as a row of a `RowGroup`. It binds to Formik by itself rather than through
 * TextField, whose value handling was in conflict with the menu's.
 *
 * Check out https://www.npmjs.com/package/@rnpp-packages/react-native-paper-formik
 * https://github.com/callstack/react-native-paper/issues/2305#issuecomment-778847694
 */
export const SuggestedTextField = ({
  name,
  testID,
  multiline,
  numberOfLines,
  secureTextEntry,
  label,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  maxLength,
  suggestions = [],
  disabled,
  infoText,
}: SuggestedTextFieldProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {isSubmitting} = useFormikContext();
  const [field, meta, helpers] = useField<string>(name);
  const {commonStyles} = useStyles();

  const feedback = useFieldFeedback(meta, field.value, label);

  const styles = StyleSheet.create({
    headerContainer: {
      ...commonStyles.paddingVerticalSmall,
      ...commonStyles.onMenu,
      ...commonStyles.paddingHorizontalSmall,
    },
  });

  /** Leaving the field counts as touching it. Typing and the menu don't. */
  const onBlur = () => {
    feedback.onBlur();
    void helpers.setTouched(true);
  };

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

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      onScroll={() => Keyboard.dismiss()}
      anchorPosition={'bottom'}
      header={headerComponent}
      anchor={
        <View>
          <TextInputRow
            testID={testID}
            multiline={multiline}
            numberOfLines={numberOfLines}
            secureTextEntry={secureTextEntry}
            label={feedback.label}
            helperText={infoText}
            errorText={feedback.errorText}
            right={
              <RowIconButton
                testID={testID.replace(/-[^-]+$/, 'Suggestions-button')}
                icon={AppIcons.menu}
                accessibilityLabel={label ? `Suggestions for ${label}` : 'Suggestions'}
                onPress={toggleMenu}
                disabled={disabled || isSubmitting}
              />
            }
            inputMode={inputMode}
            autoCapitalize={autoCapitalize}
            autoCorrect={autoCorrect}
            spellCheck={spellCheck}
            maxLength={maxLength}
            onChangeText={onValueChange}
            onFocus={feedback.onFocus}
            onBlur={onBlur}
            value={field.value}
            disabled={disabled || isSubmitting}
          />
        </View>
      }>
      {suggestions.map((suggestion, index) => {
        return <Menu.Item key={index} title={suggestion} onPress={() => onValueChange(suggestion)} />;
      })}
    </AppMenu>
  );
};
