import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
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
        <FormView>
          <DirtyDetectionField />
          <TextField
            autoCapitalize={'none'}
            autoCorrect={false}
            spellCheck={false}
            name={'keyword'}
            testID={'keyword-input'}
          />
          <PrimaryActionButton
            onPress={handleSubmit}
            buttonText={'Save'}
            disabled={isSubmitting}
            isLoading={isSubmitting}
            testID={'keywordSave-button'}
            keyboardSubmit={true}
          />
        </FormView>
      )}
    </Formik>
  );
};
