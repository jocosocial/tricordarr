import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {KeywordValidation} from '#src/Libraries/ValidationSchema';
import type {KeywordFormValues} from '#src/Types/FormValues';

const validationSchema = Yup.object().shape({
  keyword: KeywordValidation,
});

interface KeywordFormProps {
  onSave: (values: KeywordFormValues, helpers: FormikHelpers<KeywordFormValues>) => void;
}

const initialFormValues: KeywordFormValues = {
  keyword: '',
};

export const KeywordForm = ({onSave}: KeywordFormProps) => {
  return (
    <Formik enableReinitialize initialValues={initialFormValues} onSubmit={onSave} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Add New Word'}>
            <TextField
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              name={'keyword'}
              testID={'keyword-input'}
              label={'Keyword'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              onPress={handleSubmit}
              buttonText={'Save'}
              disabled={isSubmitting}
              isLoading={isSubmitting}
              testID={'keywordSave-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
