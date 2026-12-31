import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {APIImage} from '#src/Components/Images/APIImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {AdminHuntPuzzleFormValues} from '#src/Types/FormValues';

interface AdminPuzzleFormProps {
  initialValues: AdminHuntPuzzleFormValues;
  /** The puzzle's sticker, shown but not editable: the server only takes one when the hunt is created. */
  stickerFilename?: string;
  onSubmit: (values: AdminHuntPuzzleFormValues, helpers: FormikHelpers<AdminHuntPuzzleFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  title: Yup.string().required('Title is required'),
  body: Yup.string().required('Body is required'),
  answer: Yup.string().required('Answer is required'),
});

/**
 * Form for editing one puzzle of an existing hunt.
 */
export const AdminPuzzleForm = ({initialValues, stickerFilename, onSubmit}: AdminPuzzleFormProps) => {
  const {commonStyles, layout} = useStyles();

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Puzzle'}>
            <TextField name={'title'} testID={'puzzleTitle-field'} label={'Title'} />
            <TextField name={'body'} testID={'puzzleBody-field'} label={'Body'} multiline={true} numberOfLines={6} />
            <TextField name={'answer'} testID={'puzzleAnswer-field'} label={'Answer'} />
          </FormSection>
          <FormSection title={'Unlock'}>
            <BooleanField
              name={'clearUnlockTime'}
              testID={'puzzleClearUnlock-field'}
              label={'No unlock time'}
              helperText={'When on, the puzzle is available immediately and any scheduled unlock is cleared.'}
            />
            {!values.clearUnlockTime && (
              <>
                <DatePickerField name={'unlockTimeDate'} testID={'puzzleUnlockDate-button'} label={'Unlock Date'} />
                <TimePickerField name={'unlockTimeTime'} testID={'puzzleUnlockTime-button'} />
              </>
            )}
          </FormSection>
          {!!stickerFilename && (
            <FormSection title={'Sticker'}>
              <APIImage path={stickerFilename} maxWidth={layout.imageMaxWidth} />
              <Text style={commonStyles.onBackground}>
                Players get this for solving the puzzle. It cannot be changed after the hunt is created.
              </Text>
            </FormSection>
          )}
          <FormSection title={'Hints'}>
            <TextField
              name={'hintsJson'}
              testID={'puzzleHints-field'}
              label={'Hints JSON'}
              multiline={true}
              numberOfLines={4}
              infoText={'Object of string keys to hint text. Existing hints can be updated; they cannot be deleted.'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'puzzleSave-button'}
              buttonText={'Save'}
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
