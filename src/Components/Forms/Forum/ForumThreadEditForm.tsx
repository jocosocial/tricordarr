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
import type {ForumData} from '#src/Structs/ControllerStructs';
import type {ForumThreadValues} from '#src/Types/FormValues';

interface ForumThreadEditFormProps {
  forumData: ForumData;
  onSubmit: (values: ForumThreadValues, helpers: FormikHelpers<ForumThreadValues>) => void;
}

const validationSchema = Yup.object().shape({
  title: InfoStringValidation,
});

export const ForumThreadEditForm = ({forumData, onSubmit}: ForumThreadEditFormProps) => {
  const initialValues: ForumThreadValues = {
    title: forumData.title,
  };
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField name={'title'} testID={'forumEditTitle-input'} label={'Title'} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'forumEditSave-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
