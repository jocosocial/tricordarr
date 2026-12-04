import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {FormView} from '#src/Components/Forms/FormView';
import {PasswordValidation} from '#src/Libraries/ValidationSchema';
import type {ChangePasswordFormValues} from '#src/Types/FormValues';

interface ChangePasswordFormProps {
  onSubmit: (values: ChangePasswordFormValues, helpers: FormikHelpers<ChangePasswordFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  currentPassword: Yup.string().required('Must provide current password.'),
  newPassword: PasswordValidation,
  newPasswordVerify: Yup.string().oneOf([Yup.ref('newPassword')], 'Passwords must match.'),
});

const initialValues: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  newPasswordVerify: '',
};

// https://formik.org/docs/guides/react-native
export const ChangePasswordForm = ({onSubmit}: ChangePasswordFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting}) => (
        <FormView>
          <DirtyDetectionField />
          <SecureTextField name={'currentPassword'} testID={'changePasswordCurrent-input'} label={'Password'} />
          <SecureTextField name={'newPassword'} testID={'changePasswordNew-input'} label={'New Password'} />
          <SecureTextField name={'newPasswordVerify'} testID={'changePasswordVerify-input'} label={'Verify Password'} />
          <PrimaryActionButton
            disabled={!values.currentPassword || !values.newPassword || !values.newPasswordVerify || isSubmitting}
            isLoading={isSubmitting}
            onPress={handleSubmit}
            buttonText={'Change Password'}
            testID={'changePasswordSubmit-button'}
          />
        </FormView>
      )}
    </Formik>
  );
};
