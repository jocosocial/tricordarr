import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {AccountRecoveryValidation, RegistrationCodeValidation} from '#src/Libraries/ValidationSchema';
import type {UsernameLookupFormValues} from '#src/Types/FormValues';

interface UsernameLookupFormProps {
  onSubmit: (values: UsernameLookupFormValues, helpers: FormikHelpers<UsernameLookupFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  registrationCode: RegistrationCodeValidation,
  recoveryKey: AccountRecoveryValidation,
});

const initialValues: UsernameLookupFormValues = {
  registrationCode: '',
  recoveryKey: '',
};

/**
 * Collects the registration code and verification string needed to look up a forgotten
 * username. Presentational only; the caller owns the mutation.
 */
export const UsernameLookupForm = ({onSubmit}: UsernameLookupFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <GroupedFormView>
          <FormSection>
            <TextField
              name={'registrationCode'}
              testID={'usernameLookupCode-input'}
              label={'Registration Code'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              infoText={'Mailed to you by THO before the cruise. Spaces are optional.'}
            />
            <TextField
              name={'recoveryKey'}
              testID={'usernameLookupKey-input'}
              label={'Recovery Key or Password'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              infoText={'Your Recovery Key (displayed when you created your account) or your current password.'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!values.registrationCode || !values.recoveryKey || !isValid || isSubmitting}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Find Username'}
              testID={'usernameLookupSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
