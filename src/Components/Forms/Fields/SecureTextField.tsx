import React from 'react';
import {TextInput} from 'react-native-paper';

import {TextField} from '#src/Components/Forms/Fields/TextField';
import {AppIcons} from '#src/Enums/Icons';

interface SecureTextFieldProps {
  name: string;
  testID: string;
  label: string;
  textContentType?: 'password' | 'newPassword' | 'none';
  autoComplete?: 'password' | 'password-new' | 'off';
  showErrorWithoutTouch?: boolean;
  disabled?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  spellCheck?: boolean;
}

export const SecureTextField = (props: SecureTextFieldProps) => {
  const [secure, setSecure] = React.useState(true);
  const onBlur = () => {
    setSecure(true);
  };
  return (
    <TextField
      name={props.name}
      testID={props.testID}
      label={props.label}
      left={<TextInput.Icon icon={AppIcons.password} />}
      right={<TextInput.Icon onPress={() => setSecure(!secure)} icon={secure ? AppIcons.show : AppIcons.hide} />}
      secureTextEntry={secure}
      onBlur={onBlur}
      textContentType={props.textContentType}
      autoComplete={props.autoComplete}
      showErrorWithoutTouch={props.showErrorWithoutTouch}
      disabled={props.disabled}
      autoCapitalize={props.autoCapitalize}
      autoCorrect={props.autoCorrect}
      spellCheck={props.spellCheck}
    />
  );
};
