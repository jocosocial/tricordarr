import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {UsernameValidation} from '#src/Libraries/ValidationSchema';
import type {ChangeUsernameFormValues} from '#src/Types/FormValues';

interface ChangeUsernameFormProps {
  onSubmit: (values: ChangeUsernameFormValues, helpers: FormikHelpers<ChangeUsernameFormValues>) => void;
  initialValues: ChangeUsernameFormValues;
}

const validationSchema = Yup.object().shape({
  username: UsernameValidation,
});

/**
 * Username field prefilled with the current name. Save stays disabled until the value changes.
 */
export const ChangeUsernameForm = ({onSubmit, initialValues}: ChangeUsernameFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, dirty}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <UsernameTextField testID={'changeUsername-input'} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!values.username || isSubmitting || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'changeUsernameSave-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
