import {useField} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text, TextInput} from 'react-native-paper';

import {AppChip} from '#src/Components/Chips/AppChip';
import {HelperText} from '#src/Components/Text/HelperText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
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
  const {theme} = useAppTheme();
  const [field, _meta, helpers] = useField<string[]>(name);
  const [inputValue, setInputValue] = React.useState('');

  const styles = StyleSheet.create({
    chipsContainer: {
      ...commonStyles.chipContainer,
      ...commonStyles.paddingHorizontalSmall,
    },
    parentContainer: {
      ...commonStyles.flex,
    },
    inputContainer: {
      ...commonStyles.flex,
      ...commonStyles.flexRow,
      ...commonStyles.paddingBottomSmall,
      ...commonStyles.paddingHorizontalSmall,
    },
    buttonContainer: {
      ...commonStyles.flexEnd,
    },
    fieldContainer: {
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

  const removeValue = async (value: string) => {
    await helpers.setValue(field.value.filter(v => v !== value));
    if (onRemoveValue) {
      onRemoveValue();
    }
  };

  return (
    <View style={styles.parentContainer}>
      {label && <Text>{label}</Text>}
      {helperText && <HelperText type={'info'}>{helperText}</HelperText>}
      <View style={styles.chipsContainer}>
        {field.value.flatMap(value => (
          <AppChip key={value} style={commonStyles.chip} onClose={() => removeValue(value)}>
            {value}
          </AppChip>
        ))}
      </View>
      <View style={styles.inputContainer}>
        <View style={styles.fieldContainer}>
          <TextInput
            testID={testID}
            mode={'outlined'}
            inputMode={'text'}
            keyboardType={'default'}
            autoCapitalize={'none'}
            autoCorrect={false}
            spellCheck={false}
            value={inputValue}
            onChangeText={setInputValue}
            multiline={false}
            label={inputLabel}
            disabled={disabled}
            {...keyboardSubmitProps}
          />
        </View>
        <View style={styles.buttonContainer}>
          <IconButton
            testID={testID.replace(/-input$/, 'Add-button')}
            mode={'contained'}
            iconColor={theme.colors.onBackground}
            disabled={!inputValue || disabled}
            icon={AppIcons.new}
            onPress={() => addValue(inputValue)}
          />
        </View>
      </View>
    </View>
  );
};
