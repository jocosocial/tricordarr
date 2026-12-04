import React from 'react';

import {TextField} from '#src/Components/Forms/Fields/TextField';
import {isIOS} from '#src/Libraries/Platform/Detection';

interface EmailTextFieldProps {
  name: string;
  testID: string;
  label: string;
}

// keyboardType='email-address' on Android sets InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
// without InputType.TYPE_CLASS_TEXT, which causes the cursor to be invisible on many devices.
// Same upstream React Native bug as keyboardType='url' (facebook/react-native#32782).
// textContentType is iOS-only; autoComplete is the Android equivalent for autofill hints.
export const EmailTextField = (props: EmailTextFieldProps) => {
  return (
    <TextField
      name={props.name}
      testID={props.testID}
      label={props.label}
      autoCapitalize={'none'}
      autoCorrect={false}
      spellCheck={false}
      textContentType={'emailAddress'}
      autoComplete={'email'}
      keyboardType={isIOS ? 'email-address' : 'default'}
    />
  );
};
