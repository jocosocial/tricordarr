import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import {View} from 'react-native';
import {Checkbox, Text} from 'react-native-paper';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {PasswordValidation, RecoveryKeyValidation, UsernameValidation} from '#src/Libraries/ValidationSchema';
import type {UserCreateFormValues} from '#src/Types/FormValues';

interface UserCreateFormProps {
  onConductPress: () => void;
  onSubmit: (values: UserCreateFormValues, helpers: FormikHelpers<UserCreateFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  // This is 7 for the space that often comes with a copy+paste from the emails.
  verification: RecoveryKeyValidation,
  username: UsernameValidation,
  password: PasswordValidation,
  passwordVerify: Yup.string().oneOf([Yup.ref('password')], 'Passwords must match.'),
  agreedToConduct: Yup.boolean().oneOf([true]),
});

const initialValues: UserCreateFormValues = {
  username: '',
  password: '',
  passwordVerify: '',
  verification: '',
  agreedToConduct: false,
};

// https://formik.org/docs/guides/react-native
export const UserCreateForm = ({onSubmit, onConductPress}: UserCreateFormProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const styles = {
    consentRow: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    consentText: commonStyles.flex,
    consentLink: {color: theme.colors.twitarrNeutralButton, textDecorationLine: 'underline' as const},
  };
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid, setFieldValue}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Registration'}>
            <TextField
              name={'verification'}
              testID={'registerVerification-input'}
              label={'Registration Code'}
              autoCapitalize={'characters'}
              autoCorrect={false}
              spellCheck={false}
              maxLength={7}
              textContentType={'oneTimeCode'}
              autoComplete={'off'}
              ignoreEmptyBlur={true}
            />
          </FormSection>
          <FormSection title={'Account'}>
            <UsernameTextField testID={'registerUsername-input'} ignoreEmptyBlur={true} />
            <SecureTextField
              name={'password'}
              testID={'registerPassword-input'}
              label={'Password'}
              textContentType={'newPassword'}
              autoComplete={'password-new'}
              ignoreEmptyBlur={true}
            />
            <SecureTextField
              name={'passwordVerify'}
              testID={'registerPasswordVerify-input'}
              label={'Verify Password'}
              textContentType={'newPassword'}
              autoComplete={'password-new'}
              ignoreEmptyBlur={true}
            />
          </FormSection>
          <FormSection title={'Code of Conduct'}>
            <View style={styles.consentRow}>
              <Checkbox.Android
                testID={'registerConduct-checkbox'}
                accessibilityLabel={'Agree to the Twit-arr Code of Conduct'}
                status={values.agreedToConduct ? 'checked' : 'unchecked'}
                onPress={() => setFieldValue('agreedToConduct', !values.agreedToConduct)}
              />
              <Text style={styles.consentText}>
                I have read and agree to the Twit-arr Guidelines, the JoCo Cruise Code of Conduct, and the{' '}
                <Text style={styles.consentLink} onPress={onConductPress} testID={'registerConduct-link'}>
                  Twit-arr Code of Conduct
                </Text>
                .
              </Text>
            </View>
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={
                !values.agreedToConduct ||
                !values.username ||
                !values.password ||
                !values.passwordVerify ||
                !values.verification ||
                !isValid ||
                isSubmitting
              }
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Create'}
              testID={'registerSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
