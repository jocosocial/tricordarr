import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {EventFeedbackData} from '#src/Structs/ControllerStructs';

interface EventFeedbackFormProps {
  onSubmit: (values: EventFeedbackData, helpers: FormikHelpers<EventFeedbackData>) => void;
  initialValues: EventFeedbackData;
  buttonText?: string;
  isEdit?: boolean;
  /** The feedback was saved and the screen is closing. */
  isSaved?: boolean;
}

const optionalFeedbackText = Yup.string()
  .max(2000, 'Must be less than 2000 characters.')
  .test('maxLines', 'Must be less than 25 lines', value => {
    if (!value) {
      return true;
    }
    return value.split(/\r\n|\r|\n/).length <= 25;
  });

const validationSchema = Yup.object().shape({
  hostName: Yup.string().required('Cannot be empty.').max(80),
  attendance: Yup.string().max(40),
  recapString: optionalFeedbackText,
  issuesString: optionalFeedbackText,
});

/**
 * Host-side shadow event feedback fields. Title is read-only; location and time stay on the selected event.
 */
export const EventFeedbackForm = ({
  onSubmit,
  initialValues,
  buttonText = 'Submit',
  isEdit = false,
  isSaved = false,
}: EventFeedbackFormProps) => {
  return (
    <Formik
      enableReinitialize={true}
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <GroupedFormView>
          <DirtyDetectionField isSaved={isSaved} restore={true} />
          <FormSection title={'Details'}>
            <TextField name={'eventTitle'} testID={'eventFeedbackTitle-input'} label={'Event'} disabled={true} />
            <TextField
              name={'hostName'}
              testID={'eventFeedbackHostName-input'}
              label={'Your Name'}
              autoCapitalize={'words'}
              maxLength={80}
            />
            <TextField
              name={'attendance'}
              testID={'eventFeedbackAttendance-input'}
              label={'Attendance Estimate'}
              maxLength={40}
            />
          </FormSection>
          <FormSection title={'Feedback'}>
            <TextField
              name={'recapString'}
              testID={'eventFeedbackRecap-input'}
              label={'How did everything go?'}
              multiline={true}
              numberOfLines={5}
              maxLength={2000}
              autoCapitalize={'sentences'}
            />
            <TextField
              name={'issuesString'}
              testID={'eventFeedbackIssues-input'}
              label={'Any issues?'}
              multiline={true}
              numberOfLines={5}
              maxLength={2000}
              autoCapitalize={'sentences'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid || (isEdit && !dirty)}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={buttonText}
              testID={'eventFeedbackSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
