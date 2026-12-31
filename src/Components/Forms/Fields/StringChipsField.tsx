import {useField} from 'formik';
import React from 'react';
import {type BlurEvent, type FocusEvent, StyleSheet, type TextInputInstance, View} from 'react-native';

import {AppChip} from '#src/Components/Chips/AppChip';
import {FieldRow} from '#src/Components/Forms/Fields/FieldRow';
import {RowIconButton} from '#src/Components/Forms/Fields/RowIconButton';
import {RowTextInput} from '#src/Components/Forms/Fields/RowTextInput';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useKeyboardSubmit} from '#src/Hooks/Keyboard/useKeyboardSubmit';

interface StringChipsFieldProps {
  name: string;
  testID: string;
  label?: string;
  helperText?: string;
  onAddValue?: () => void;
  onRemoveValue?: () => void;
  inputLabel?: string;
  disabled?: boolean;
}

/** A list of typed values, bound to a Formik field, as a row of a `RowGroup`: chips, then an input that adds one. */
export const StringChipsField = ({
  name,
  testID,
  label,
  helperText,
  onAddValue,
  onRemoveValue,
  inputLabel = 'Add new value',
  disabled = false,
}: StringChipsFieldProps) => {
  const {commonStyles} = useStyles();
  const [field, _meta, helpers] = useField<string[]>(name);
  const [inputValue, setInputValue] = React.useState('');
  const [focused, setFocused] = React.useState(false);
  const inputRef = React.useRef<TextInputInstance>(null);

  const styles = StyleSheet.create({
    inputContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    input: {
      ...commonStyles.flex,
    },
  });

  // The owner saves in onAddValue, so it runs only once the new list has rendered. A tap flushes the update at once,
  // but Cmd+Return comes from native code and does not, and saving early would store the old list.
  const addPendingRef = React.useRef(false);
  React.useEffect(() => {
    if (addPendingRef.current) {
      addPendingRef.current = false;
      onAddValue?.();
    }
  }, [field.value, onAddValue]);

  const addValue = async (value: string) => {
    // https://stackoverflow.com/questions/1988349/array-push-if-does-not-exist
    const existingIndex = field.value.findIndex(v => v === value);
    if (existingIndex === -1) {
      addPendingRef.current = true;
      setInputValue('');
      await helpers.setValue(field.value.concat([value]));
    }
  };

  const keyboardSubmitProps = useKeyboardSubmit(() => {
    if (inputValue && !disabled) {
      void addValue(inputValue);
    }
  });

  const handleFocus = (event: FocusEvent) => {
    setFocused(true);
    keyboardSubmitProps.onFocus(event);
  };

  const handleBlur = (_event: BlurEvent) => {
    setFocused(false);
    keyboardSubmitProps.onBlur();
  };

  const removeValue = async (value: string) => {
    await helpers.setValue(field.value.filter(v => v !== value));
    if (onRemoveValue) {
      onRemoveValue();
    }
  };

  return (
    <FieldRow
      label={label}
      helperText={helperText}
      focused={focused}
      disabled={disabled}
      onPress={() => inputRef.current?.focus()}>
      <View style={commonStyles.chipContainer}>
        {field.value.flatMap(value => (
          <AppChip key={value} style={commonStyles.chip} onClose={() => removeValue(value)}>
            {value}
          </AppChip>
        ))}
      </View>
      <View style={styles.inputContainer}>
        <View style={styles.input}>
          <RowTextInput
            testID={testID}
            inputRef={inputRef}
            inputMode={'text'}
            keyboardType={'default'}
            autoCapitalize={'none'}
            autoCorrect={false}
            spellCheck={false}
            value={inputValue}
            onChangeText={setInputValue}
            placeholder={inputLabel}
            accessibilityLabel={inputLabel}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
          />
        </View>
        <RowIconButton
          testID={testID.replace(/-input$/, 'Add-button')}
          accessibilityLabel={inputLabel}
          icon={AppIcons.new}
          disabled={!inputValue || disabled}
          onPress={() => addValue(inputValue)}
        />
      </View>
    </FieldRow>
  );
};
