import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {InfoStringValidation} from '#src/Libraries/ValidationSchema';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {ForumThreadValues} from '#src/Types/FormValues';

interface SeamailEditFormProps {
  fez: FezData;
  onSubmit: (values: ForumThreadValues, helpers: FormikHelpers<ForumThreadValues>) => void;
}

const validationSchema = Yup.object().shape({
  title: InfoStringValidation,
});

export const SeamailEditForm = ({fez, onSubmit}: SeamailEditFormProps) => {
  const initialValues: ForumThreadValues = {
    title: fez.title,
  };
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField name={'title'} testID={'seamailEditTitle-input'} label={'Title'} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'seamailEditSave-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
