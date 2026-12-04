import React from 'react';
import {TextInput} from 'react-native-paper';

import {TextField} from '#src/Components/Forms/Fields/TextField';
import {AppIcons} from '#src/Enums/Icons';

interface UsernameTextFieldProps {
  testID: string;
  name?: string;
  label?: string;
  showErrorWithoutTouch?: boolean;
  /** Omit the leading user icon. */
  hideIcon?: boolean;
}

/**
 * Identifier field for Twitarr/Discord/Sched usernames.
 * Disables capitalization, autocorrect, and spell check so the OS does not
 * rewrite handles (https://github.com/jocosocial/tricordarr/issues/497).
 */
export const UsernameTextField = ({
  testID,
  name = 'username',
  label = 'Username',
  showErrorWithoutTouch,
  hideIcon = false,
}: UsernameTextFieldProps) => {
  return (
    <TextField
      name={name}
      testID={testID}
      label={label}
      left={hideIcon ? undefined : <TextInput.Icon icon={AppIcons.user} />}
      autoCapitalize={'none'}
      autoCorrect={false}
      spellCheck={false}
      textContentType={'username'}
      autoComplete={'username'}
      showErrorWithoutTouch={showErrorWithoutTouch}
    />
  );
};
