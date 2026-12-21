import {useField, useFormikContext} from 'formik';
import React, {type ReactNode} from 'react';
import {
  type FocusEvent,
  type KeyboardTypeOptions,
  TextInput as NativeTextInput,
  type StyleProp,
  StyleSheet,
  type TextInputProps,
  type TextInputSelectionChangeEvent,
  type TextStyle,
  View,
} from 'react-native';
import {TextInput} from 'react-native-paper';
import type {RenderProps} from 'react-native-paper/lib/typescript/components/TextInput/types';

import {HelperText} from '#src/Components/Text/HelperText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {isIOS} from '#src/Libraries/Platform/Detection';
import type {RNInputModeOptions} from '#src/Types';

export interface TextFieldProps {
  name: string;
  testID: string;
  mode?: 'flat' | 'outlined' | undefined;
  multiline?: boolean;
  numberOfLines?: number;
  label?: string;
  left?: ReactNode;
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
  innerTextStyle?: StyleProp<TextStyle>;
  infoText?: string;
  /** Hint text shown while the field is empty. */
  placeholder?: string;
  onBlur?: (e?: FocusEvent) => void;
  disabled?: boolean;
  onSelectionChange?: (event: TextInputSelectionChangeEvent) => void;
  trimOnBlur?: boolean;
  showErrorWithoutTouch?: boolean;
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

/**
 * Paper's native input for a secure field on iOS. Paper always gives its input an explicit text alignment, and with
 * one set an unfocused secure field wraps a value wider than itself onto a second, clipped line. Without the
 * alignment, clipping keeps the dots on one line, but they spill past the input, so its bounds are clipped too.
 * The default (natural) alignment still follows the layout direction.
 */
const renderSecureInputIOS = ({ref, style, ...props}: RenderProps) => {
  const {textAlign: _textAlign, ...inputStyle} = StyleSheet.flatten(style) ?? {};
  const styles = StyleSheet.create({input: {...inputStyle, overflow: 'hidden'}});
  return (
    <NativeTextInput
      {...(props as TextInputProps)}
      ref={ref as React.ComponentProps<typeof NativeTextInput>['ref']}
      lineBreakModeIOS={'clip'}
      style={styles.input}
    />
  );
};

// @TODO make this type-generic
export const TextField = ({
  name,
  testID,
  mode = 'outlined',
  multiline = false,
  numberOfLines = 1,
  secureTextEntry = false,
  label,
  left,
  right,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  maxLength,
  onFocus,
  keyboardType,
  onChangeText,
  innerTextStyle,
  infoText,
  placeholder,
  onBlur,
  disabled,
  onSelectionChange,
  trimOnBlur = true,
  showErrorWithoutTouch = true,
  textContentType,
  autoComplete,
}: TextFieldProps) => {
  const {isSubmitting} = useFormikContext();
  const {theme} = useAppTheme();
  const [field, meta, helpers] = useField<string>(name);
  const {styleDefaults} = useStyles();
  const {scale} = useTextScale();

  // Calculate minHeight based on numberOfLines
  const calculatedMinHeight = 16 * scale * numberOfLines + styleDefaults.marginSize * 2;

  // Determine whether to show validation errors.
  // showErrorWithoutTouch=true (default): Show errors immediately, even if field hasn't been touched.
  //   - Used in data entry forms where users need immediate feedback about required fields.
  //   - E.g., LfgForm, where users should see what's required before interacting.
  // showErrorWithoutTouch=false: Only show errors after field has been touched by user.
  //   - Used in login/registration forms to prevent iOS autofill race conditions.
  //   - Autofill can trigger blur before value syncs, causing false "field is empty" errors.
  //   - By requiring 'touched', we avoid showing stale errors during autofill.
  const shouldShowError = showErrorWithoutTouch ? !!meta.error : !!meta.error && meta.touched;
  const isFieldDisabled = disabled || isSubmitting;

  const styles = StyleSheet.create({
    outline: {
      borderColor: shouldShowError ? theme.colors.error : theme.colors.onBackground,
    },
    textInput: {
      minHeight: calculatedMinHeight,
    },
    disabledInfoText: {
      color: theme.colors.onSurfaceDisabled,
      paddingHorizontal: 0,
    },
    errorText: {
      paddingHorizontal: 0,
    },
    infoText: {
      paddingHorizontal: 0,
    },
  });

  const handleValueChange = (value: string) => {
    void helpers.setValue(value);
  };

  const handleBlurEvent = (event: FocusEvent) => {
    // For autofill-enabled forms (showErrorWithoutTouch=false), don't mark empty fields as touched on blur.
    // This prevents autofill race condition where blur fires before value syncs, causing false errors.
    // For regular forms (showErrorWithoutTouch=true), always mark as touched to show validation errors.
    if (!showErrorWithoutTouch && (!field.value || (typeof field.value === 'string' && !field.value.trim()))) {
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
    <View>
      <TextInput
        testID={testID}
        keyboardType={keyboardType}
        textColor={isFieldDisabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground} // @TODO this isnt working
        label={label}
        placeholder={placeholder}
        mode={mode}
        multiline={multiline}
        onChangeText={onChangeText || handleValueChange}
        onBlur={handleBlurEvent}
        value={field.value}
        error={shouldShowError}
        numberOfLines={numberOfLines}
        disabled={isFieldDisabled}
        left={left}
        right={right}
        secureTextEntry={secureTextEntry}
        render={secureTextEntry && isIOS ? renderSecureInputIOS : undefined}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        spellCheck={spellCheck}
        maxLength={maxLength}
        onFocus={onFocus}
        style={[styles.textInput, innerTextStyle]}
        onSelectionChange={onSelectionChange}
        outlineStyle={styles.outline}
        textContentType={textContentType}
        autoComplete={autoComplete}
      />
      {infoText && (
        <HelperText type={'info'} style={isFieldDisabled ? styles.disabledInfoText : styles.infoText}>
          {infoText}
        </HelperText>
      )}
      {shouldShowError && (
        <HelperText type={'error'} style={styles.errorText}>
          {meta.error}
        </HelperText>
      )}
    </View>
  );
};
