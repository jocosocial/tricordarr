import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {HuntPuzzlesFields} from '#src/Components/Forms/Admin/HuntPuzzlesFields';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {AdminHuntFormValues} from '#src/Types/FormValues';

interface AdminHuntFormProps {
  initialValues: AdminHuntFormValues;
  onSubmit: (values: AdminHuntFormValues, helpers: FormikHelpers<AdminHuntFormValues>) => void;
  buttonText: string;
  showPuzzlesField: boolean;
}

const validationSchema = Yup.object().shape({
  title: Yup.string().required('Title is required'),
  description: Yup.string().required('Description is required'),
});

/**
 * Form for a hunt's title and description, and when creating one, its puzzles.
 */
export const AdminHuntForm = ({initialValues, onSubmit, buttonText, showPuzzlesField}: AdminHuntFormProps) => {
  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Hunt'}>
            <TextField name={'title'} testID={'huntTitle-field'} label={'Title'} />
            <TextField
              name={'description'}
              testID={'huntDescription-field'}
              label={'Description'}
              multiline={true}
              numberOfLines={4}
            />
          </FormSection>
          {showPuzzlesField && <HuntPuzzlesFields />}
          <FormView>
            <PrimaryActionButton
              testID={'huntSave-button'}
              buttonText={buttonText}
              onPress={handleSubmit}
              disabled={!isValid || isSubmitting}
              isLoading={isSubmitting}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
