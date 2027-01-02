import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {UrlTextField} from '#src/Components/Forms/Fields/UrlTextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {SchedImportFormValues} from '#src/Types/FormValues';

interface SchedImportFormProps {
  initialValues: SchedImportFormValues;
  onSubmit: (values: SchedImportFormValues, helpers: FormikHelpers<SchedImportFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  username: Yup.string().required().min(3),
});

export const SchedImportForm = (props: SchedImportFormProps) => {
  return (
    <Formik initialValues={props.initialValues} onSubmit={props.onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <GroupedFormView>
          <FormSection>
            <UrlTextField name={'schedUrl'} testID={'schedImportUrl-input'} label={'Sched URL'} />
            <UsernameTextField testID={'schedImportUsername-input'} label={'Sched.com Username'} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!isValid || isSubmitting || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Import'}
              testID={'schedImportSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
