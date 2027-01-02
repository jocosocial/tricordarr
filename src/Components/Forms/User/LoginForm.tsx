import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {AppPaths} from '#src/Libraries/AppPaths';
import {PasswordValidation, UsernameValidation} from '#src/Libraries/ValidationSchema';
import type {LoginFormValues} from '#src/Types/FormValues';
import type {OnboardingMode} from '#src/Types/RouteParams';

interface LoginFormProps {
  onSubmit: (values: LoginFormValues, helpers: FormikHelpers<LoginFormValues>) => void;
  /** Pre-fill the username (signing a revoked or signed-out account back in). */
  initialUsername?: string;
  /**
   * Handed to Forgot Password / Forgot Username so they act on the server this form is logging in
   * to, which is not necessarily the active session's.
   */
  recoveryParams?: {serverUrl?: string; mode?: OnboardingMode};
}

const validationSchema = Yup.object().shape({
  username: UsernameValidation,
  password: PasswordValidation,
});

const initialValues: LoginFormValues = {
  username: '',
  password: '',
};

/**
 * The login form. The button follows the schema itself rather than Formik's `isValid`, which reads
 * true until the first validation run, so a prefilled or short value would not disable it.
 */
// https://formik.org/docs/guides/react-native
export const LoginForm = ({onSubmit, initialUsername = '', recoveryParams}: LoginFormProps) => {
  return (
    <Formik
      initialValues={{...initialValues, username: initialUsername}}
      onSubmit={onSubmit}
      validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting}) => (
        <GroupedFormView>
          <FormSection>
            <UsernameTextField testID={'loginUsername-input'} ignoreEmptyBlur={true} />
            <SecureTextField
              name={'password'}
              testID={'loginPassword-input'}
              label={'Password'}
              textContentType={'password'}
              autoComplete={'password'}
              ignoreEmptyBlur={true}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!validationSchema.isValidSync(values) || isSubmitting}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Login'}
              testID={'loginSubmit-button'}
              keyboardSubmit={true}
            />
          </FormView>
          <FormSection title={'Trouble signing in?'}>
            <NavigationListItem
              testID={'loginForgotPassword-button'}
              title={'Forgot Password'}
              navPath={AppPaths.accountRecovery(recoveryParams)}
            />
            <NavigationListItem
              testID={'loginForgotUsername-button'}
              title={'Forgot Username'}
              navPath={AppPaths.usernameLookup(recoveryParams)}
            />
          </FormSection>
        </GroupedFormView>
      )}
    </Formik>
  );
};
