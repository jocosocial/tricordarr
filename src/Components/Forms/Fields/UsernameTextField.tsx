import React from 'react';

import {TextField} from '#src/Components/Forms/Fields/TextField';

interface UsernameTextFieldProps {
  testID: string;
  name?: string;
  label?: string;
  ignoreEmptyBlur?: boolean;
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
  ignoreEmptyBlur,
}: UsernameTextFieldProps) => {
  return (
    <TextField
      name={name}
      testID={testID}
      label={label}
      autoCapitalize={'none'}
      autoCorrect={false}
      spellCheck={false}
      textContentType={'username'}
      autoComplete={'username'}
      ignoreEmptyBlur={ignoreEmptyBlur}
    />
  );
};
