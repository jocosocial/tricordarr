import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {createLogger} from '#src/Libraries/Logger';
import {SignedIntegerValidation} from '#src/Libraries/ValidationSchema';
import type {TimeSettingsFormValues} from '#src/Types/FormValues';

const logger = createLogger('TimeSettingsForm.tsx');

interface TimeSettingsFormProps {
  initialValues: TimeSettingsFormValues;
  onSubmit: (values: TimeSettingsFormValues, helpers: FormikHelpers<TimeSettingsFormValues>) => void;
}

const validationSchema = Yup.object().shape({
  manualTimeOffset: SignedIntegerValidation,
});

export const TimeSettingsForm = (props: TimeSettingsFormProps) => {
  logger.debug('Initial values', props.initialValues);

  return (
    <Formik
      initialValues={props.initialValues}
      onSubmit={props.onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <FormView>
          <DirtyDetectionField />
          <TextField
            name={'manualTimeOffset'}
            testID={'timeSettingsOffset-input'}
            label={'Manual Time Zone Offset'}
            keyboardType={'number-pad'}
            infoText={
              "Manually specify the time zone offset from the port time zone. You should only adjust this if you were instructed to do so by THO or the TwitarrTeam. Or you really know what you're doing."
            }
          />
          <PrimaryActionButton
            disabled={!isValid || isSubmitting || !dirty}
            isLoading={isSubmitting}
            onPress={handleSubmit}
            buttonText={'Save'}
            testID={'timeSettingsSave-button'}
          />
        </FormView>
      )}
    </Formik>
  );
};
