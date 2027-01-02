import {useField, useFormikContext} from 'formik';
import React, {type ReactNode, type Ref} from 'react';
import type {FocusEvent, KeyboardTypeOptions, TextInputInstance, TextInputSelectionChangeEvent} from 'react-native';

import {TextInputRow} from '#src/Components/Forms/Fields/TextInputRow';
import {useFieldFeedback} from '#src/Hooks/Forms/useFieldFeedback';
import type {RNInputModeOptions} from '#src/Types';

export interface TextFieldProps {
  name: string;
  testID: string;
  multiline?: boolean;
  numberOfLines?: number;
  label?: string;
  /** A button at the end of the row. */
  right?: ReactNode;
  secureTextEntry?: boolean;
  inputMode?: RNInputModeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  spellCheck?: boolean;
  maxLength?: number;
  onFocus?: () => void;
  keyboardType?: KeyboardTypeOptions;
  onChangeText?: (value: string) => void;
  /** Help shown under the value. */
  infoText?: string;
  /** Put a short value, such as a count, on the right of its label. */
  inline?: boolean;
  inputRef?: Ref<TextInputInstance>;
  /** Hint text shown while the field is empty. */
  placeholder?: string;
  onBlur?: (e?: FocusEvent) => void;
  disabled?: boolean;
  onSelectionChange?: (event: TextInputSelectionChangeEvent) => void;
  trimOnBlur?: boolean;
  /** For a form the system can fill in, such as sign-in: leaving a field empty does not count as touching it. */
  ignoreEmptyBlur?: boolean;
  textContentType?:
    | 'none'
    | 'URL'
    | 'addressCity'
    | 'addressCityAndState'
    | 'addressState'
    | 'countryName'
    | 'creditCardNumber'
    | 'emailAddress'
    | 'familyName'
    | 'fullStreetAddress'
    | 'givenName'
    | 'jobTitle'
    | 'location'
    | 'middleName'
    | 'name'
    | 'namePrefix'
    | 'nameSuffix'
    | 'nickname'
    | 'organizationName'
    | 'postalCode'
    | 'streetAddressLine1'
    | 'streetAddressLine2'
    | 'sublocality'
    | 'telephoneNumber'
    | 'username'
    | 'password'
    | 'newPassword'
    | 'oneTimeCode';
  autoComplete?:
    | 'birthdate-day'
    | 'birthdate-full'
    | 'birthdate-month'
    | 'birthdate-year'
    | 'cc-csc'
    | 'cc-exp'
    | 'cc-exp-day'
    | 'cc-exp-month'
    | 'cc-exp-year'
    | 'cc-number'
    | 'email'
    | 'gender'
    | 'name'
    | 'name-family'
    | 'name-given'
    | 'name-middle'
    | 'name-middle-initial'
    | 'name-prefix'
    | 'name-suffix'
    | 'password'
    | 'password-new'
    | 'postal-address'
    | 'postal-address-country'
    | 'postal-address-extended'
    | 'postal-address-extended-postal-code'
    | 'postal-address-locality'
    | 'postal-address-region'
    | 'postal-code'
    | 'street-address'
    | 'sms-otp'
    | 'tel'
    | 'tel-country-code'
    | 'tel-national'
    | 'tel-device'
    | 'username'
    | 'username-new'
    | 'off';
}

/** A text input bound to a Formik field, as a row of a `RowGroup`. */
// @TODO make this type-generic
export const TextField = ({
  name,
  testID,
  multiline = false,
  numberOfLines = 1,
  secureTextEntry = false,
  label,
  right,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  maxLength,
  onFocus,
  keyboardType,
  onChangeText,
  infoText,
  inline = false,
  inputRef,
  placeholder,
  onBlur,
  disabled,
  onSelectionChange,
  trimOnBlur = true,
  ignoreEmptyBlur = false,
  textContentType,
  autoComplete,
}: TextFieldProps) => {
  const {isSubmitting} = useFormikContext();
  const [field, meta, helpers] = useField<string>(name);

  const feedback = useFieldFeedback(meta, field.value, label);
  const isFieldDisabled = disabled || isSubmitting;

  const handleValueChange = (value: string) => {
    void helpers.setValue(value);
  };

  const handleFocus = () => {
    feedback.onFocus();
    onFocus?.();
  };

  const handleBlurEvent = (event: FocusEvent) => {
    feedback.onBlur();
    // A form that the system fills in can blur a field before its value arrives. Counting that as a touch would
    // show "cannot be empty" over a field that is about to be filled, so there an empty field stays untouched.
    if (ignoreEmptyBlur && (!field.value || (typeof field.value === 'string' && !field.value.trim()))) {
      if (onBlur) {
        onBlur(event);
      }
      return;
    }

    if (trimOnBlur && field.value && typeof field.value === 'string') {
      const trimmedValue = field.value.trim();
      if (trimmedValue !== field.value) {
        // Set the trimmed value first
        void helpers.setValue(trimmedValue, false);
        // Use requestAnimationFrame to ensure state update propagates before validation
        requestAnimationFrame(() => {
          // Mark as touched and trigger validation on the trimmed value
          void helpers.setTouched(true, true);
        });
        // Call user's onBlur callback
        if (onBlur) {
          onBlur(event);
        }
        // Don't call handleBlur here since we're handling it manually
        return;
      }
    }
    if (onBlur) {
      onBlur(event);
    }
    void helpers.setTouched(true, true);
  };

  return (
    <TextInputRow
      testID={testID}
      label={feedback.label}
      helperText={infoText}
      errorText={feedback.errorText}
      inline={inline}
      inputRef={inputRef}
      disabled={isFieldDisabled}
      right={right}
      keyboardType={keyboardType}
      placeholder={placeholder}
      multiline={multiline}
      numberOfLines={numberOfLines}
      onChangeText={onChangeText || handleValueChange}
      onFocus={handleFocus}
      onBlur={handleBlurEvent}
      value={field.value}
      secureTextEntry={secureTextEntry}
      inputMode={inputMode}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      maxLength={maxLength}
      onSelectionChange={onSelectionChange}
      textContentType={textContentType}
      autoComplete={autoComplete}
    />
  );
};
