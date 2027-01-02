import React from 'react';
import type {TextInputInstance} from 'react-native';

import {RowIconButton} from '#src/Components/Forms/Fields/RowIconButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {AppIcons} from '#src/Enums/Icons';

interface SecureTextFieldProps {
  name: string;
  testID: string;
  label: string;
  textContentType?: 'password' | 'newPassword' | 'none';
  autoComplete?: 'password' | 'password-new' | 'off';
  ignoreEmptyBlur?: boolean;
  disabled?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  spellCheck?: boolean;
}

/** A text field for a password or key, hidden until the button at its end reveals it, and hidden again on blur. */
export const SecureTextField = (props: SecureTextFieldProps) => {
  const [secure, setSecure] = React.useState(true);
  const inputRef = React.useRef<TextInputInstance>(null);
  const onBlur = () => {
    setSecure(true);
  };
  // Hiding again on blur only works for a field that has focus, so revealing it takes the focus.
  const onToggle = () => {
    if (!inputRef.current?.isFocused()) {
      inputRef.current?.focus();
    }
    setSecure(!secure);
  };
  return (
    <TextField
      name={props.name}
      testID={props.testID}
      label={props.label}
      inputRef={inputRef}
      right={
        <RowIconButton
          testID={props.testID.replace(/-[^-]+$/, 'Reveal-button')}
          icon={secure ? AppIcons.show : AppIcons.hide}
          accessibilityLabel={secure ? `Show ${props.label}` : `Hide ${props.label}`}
          onPress={onToggle}
          disabled={props.disabled}
        />
      }
      secureTextEntry={secure}
      onBlur={onBlur}
      textContentType={props.textContentType}
      autoComplete={props.autoComplete}
      ignoreEmptyBlur={props.ignoreEmptyBlur}
      disabled={props.disabled}
      autoCapitalize={props.autoCapitalize}
      autoCorrect={props.autoCorrect}
      spellCheck={props.spellCheck}
    />
  );
};
