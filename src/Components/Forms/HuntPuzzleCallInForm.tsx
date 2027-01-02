import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {PuzzleAnswerValidation} from '#src/Libraries/ValidationSchema';
import type {HuntPuzzleCallInFormValues} from '#src/Types/FormValues';

const validationSchema = Yup.object().shape({
  puzzleAnswer: PuzzleAnswerValidation,
});

const initialFormValues: HuntPuzzleCallInFormValues = {
  puzzleAnswer: '',
};

interface HuntPuzzleCallInFormProps {
  onSubmit: (values: HuntPuzzleCallInFormValues, helpers: FormikHelpers<HuntPuzzleCallInFormValues>) => void;
}

/**
 * Answer submission form for an unsolved puzzle.
 */
export const HuntPuzzleCallInForm = ({onSubmit}: HuntPuzzleCallInFormProps) => {
  return (
    <Formik
      enableReinitialize
      initialValues={initialFormValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, values}) => (
        <GroupedFormView>
          <FormSection>
            <TextField
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              name={'puzzleAnswer'}
              label={'Answer'}
              maxLength={100}
              trimOnBlur={true}
              testID={'puzzleAnswer-input'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              onPress={handleSubmit}
              buttonText={'Submit'}
              disabled={!values.puzzleAnswer.trim() || isSubmitting}
              isLoading={isSubmitting}
              testID={'puzzleAnswerSubmit-button'}
              keyboardSubmit={true}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
