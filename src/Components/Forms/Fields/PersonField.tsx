import {useField, useFormikContext} from 'formik';
import React from 'react';
import {TextInput as NativeTextInput, View} from 'react-native';
import {TextInput} from 'react-native-paper';

import {
  MentionTextFieldProvider,
  MentionTextFieldSuggestions,
  useMentionTextFieldContext,
} from '#src/Components/Forms/Fields/MentionTextField';
import {HelperText} from '#src/Components/Text/HelperText';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface PersonFieldProps {
  name: string;
  testID: string;
  label: string;
  helperText?: string;
}

/**
 * The input of a PersonField, drawn like TextField. The mention library renders the text itself as the
 * native input's children so the picked account can be styled, which is why Paper's own value is dropped.
 * Autocorrect and spellcheck are off, since the text is a username or a name the keyboard would mangle.
 */
const PersonFieldInput = ({name, testID, label, helperText}: PersonFieldProps) => {
  const {isSubmitting} = useFormikContext();
  const {theme} = useAppTheme();
  const [field, meta] = useField<string>(name);
  const {textInputProps, setInputRefs, onBlur, mentionTriggerProps} = useMentionTextFieldContext();
  const hasError = !!meta.error;
  // The suggestions take the hint's place while they are showing, and the hint comes back after. The
  // trigger props exist whenever mentions are on; it is the keyword that says one is being typed.
  const suggesting = mentionTriggerProps?.keyword != null;

  return (
    <View>
      <TextInput
        testID={testID}
        label={label}
        mode={'outlined'}
        value={field.value}
        error={hasError}
        disabled={isSubmitting}
        textColor={theme.colors.onBackground}
        onBlur={onBlur}
        outlineStyle={{borderColor: hasError ? theme.colors.error : theme.colors.onBackground}}
        render={({value: _value, ...inputProps}) => (
          <NativeTextInput
            {...inputProps}
            {...textInputProps}
            ref={setInputRefs}
            autoCorrect={false}
            spellCheck={false}
          />
        )}
      />
      {!suggesting && helperText && <HelperText type={'info'}>{helperText}</HelperText>}
      <MentionTextFieldSuggestions below={true} />
      {hasError && <HelperText type={'error'}>{meta.error}</HelperText>}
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
