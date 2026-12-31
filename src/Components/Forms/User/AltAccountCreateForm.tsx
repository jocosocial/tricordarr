import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {PasswordValidation, UsernameValidation} from '#src/Libraries/ValidationSchema';
import type {AltAccountCreateFormValues} from '#src/Types/FormValues';

interface AltAccountCreateFormProps {
  onSubmit: (values: AltAccountCreateFormValues, helpers: FormikHelpers<AltAccountCreateFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  username: UsernameValidation,
  password: PasswordValidation,
  passwordVerify: Yup.string().oneOf([Yup.ref('password')], 'Passwords must match.'),
});

const initialValues: AltAccountCreateFormValues = {
  username: '',
  password: '',
  passwordVerify: '',
};

/**
 * Username and password for a new alt account. The alt needs no registration code because it
 * belongs to the signed-in account.
 */
export const AltAccountCreateForm = ({onSubmit}: AltAccountCreateFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <UsernameTextField testID={'altAccountUsername-input'} ignoreEmptyBlur={true} />
            <SecureTextField
              name={'password'}
              testID={'altAccountPassword-input'}
              label={'Password'}
              textContentType={'newPassword'}
              autoComplete={'password-new'}
              ignoreEmptyBlur={true}
            />
            <SecureTextField
              name={'passwordVerify'}
              testID={'altAccountPasswordVerify-input'}
              label={'Verify Password'}
              textContentType={'newPassword'}
              autoComplete={'password-new'}
              ignoreEmptyBlur={true}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!values.username || !values.password || !values.passwordVerify || !isValid || isSubmitting}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Create'}
              testID={'altAccountSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
