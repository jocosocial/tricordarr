import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {AccountRecoveryValidation, PasswordValidation, UsernameValidation} from '#src/Libraries/ValidationSchema';
import type {UserRegistrationFormValues} from '#src/Types/FormValues';

interface UserCreateFormProps {
  onSubmit: (values: UserRegistrationFormValues, helpers: FormikHelpers<UserRegistrationFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  verification: AccountRecoveryValidation,
  username: UsernameValidation,
  password: PasswordValidation,
  passwordVerify: Yup.string().oneOf([Yup.ref('password')], 'Passwords must match.'),
});

const initialValues: UserRegistrationFormValues = {
  username: '',
  password: '',
  passwordVerify: '',
  verification: '',
};

// https://formik.org/docs/guides/react-native
export const UserRecoveryForm = ({onSubmit}: UserCreateFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <GroupedFormView>
          <FormSection title={'Your Account'}>
            <TextField
              name={'verification'}
              testID={'recoveryVerification-input'}
              label={'Verification'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              infoText={
                'Can be one of: Registration Code (mailed to you before the cruise), Recovery Key (displayed when you created your account), Current Password.'
              }
            />
            <UsernameTextField testID={'recoveryUsername-input'} />
          </FormSection>
          <FormSection title={'New Password'}>
            <SecureTextField name={'password'} testID={'recoveryPassword-input'} label={'New Password'} />
            <SecureTextField
              name={'passwordVerify'}
              testID={'recoveryPasswordVerify-input'}
              label={'Verify Password'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={
                !values.username ||
                !values.password ||
                !values.passwordVerify ||
                !values.verification ||
                !isValid ||
                isSubmitting
              }
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Reset'}
              testID={'recoverySubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
