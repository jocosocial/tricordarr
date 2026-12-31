import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {UserNoteFormValues} from '#src/Types/FormValues';

interface UserNoteFormProps {
  onSubmit: (values: UserNoteFormValues, helpers: FormikHelpers<UserNoteFormValues>) => void;
  initialValues: UserNoteFormValues;
}

const validationSchema = Yup.object().shape({});

// https://formik.org/docs/guides/react-native
export const UserNoteForm = ({onSubmit, initialValues}: UserNoteFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'note'}
              testID={'userNote-input'}
              label={'Note'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={3}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!values.note || isSubmitting}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'userNoteSave-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
