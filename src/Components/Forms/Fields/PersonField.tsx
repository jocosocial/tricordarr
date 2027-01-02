import {useField, useFormikContext} from 'formik';
import React from 'react';
import {View} from 'react-native';

import {
  MentionTextFieldProvider,
  MentionTextFieldSuggestions,
  useMentionTextFieldContext,
} from '#src/Components/Forms/Fields/MentionTextField';
import {TextInputRow} from '#src/Components/Forms/Fields/TextInputRow';

interface PersonFieldProps {
  name: string;
  testID: string;
  label: string;
  helperText?: string;
}

/**
 * The input of a PersonField, drawn like TextField. The mention library renders the text itself as the
 * input's children so the picked account can be styled, which is why it is given no value.
 * Autocorrect and spellcheck are off, since the text is a username or a name the keyboard would mangle.
 */
const PersonFieldInput = ({name, testID, label, helperText}: PersonFieldProps) => {
  const {isSubmitting} = useFormikContext();
  const [, meta] = useField<string>(name);
  const {textInputProps, setInputRefs, onBlur, mentionTriggerProps} = useMentionTextFieldContext();
  // The suggestions take the hint's place while they are showing, and the hint comes back after. The
  // trigger props exist whenever mentions are on; it is the keyword that says one is being typed.
  const suggesting = mentionTriggerProps?.keyword != null;

  return (
    <View>
      <TextInputRow
        testID={testID}
        label={label}
        helperText={suggesting ? undefined : helperText}
        errorText={meta.error}
        disabled={isSubmitting}
        onBlur={onBlur}
        autoCorrect={false}
        spellCheck={false}
        {...textInputProps}
        inputRef={setInputRefs}
      />
      <MentionTextFieldSuggestions below={true} />
    </View>
  );
};

/**
 * A single field for a person who either has an account or doesn't. Typing "@" offers account
 * suggestions below the input, in place of the hint, and picking one links that account; any other
 * text is kept as free text. The field's Formik value is the mention markup, which
 * `parsePersonValue` turns into one or the other.
 */
export const PersonField = (props: PersonFieldProps) => {
  return (
    <MentionTextFieldProvider name={props.name} enableMentions={true} usersOnly={true}>
      <PersonFieldInput {...props} />
    </MentionTextFieldProvider>
  );
};
