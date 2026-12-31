import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {ShipCodePickerField} from '#src/Components/Forms/Fields/ShipCodePickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DateValidation, IntegerValidation} from '#src/Libraries/ValidationSchema';
import type {CruiseSettingsFormValues} from '#src/Types/FormValues';

interface CruiseSettingsFormProps {
  initialValues: CruiseSettingsFormValues;
  onSubmit: (values: CruiseSettingsFormValues, helpers: FormikHelpers<CruiseSettingsFormValues>) => void;
  /** The Sched API key is stored per account, so an anonymous session has nowhere to keep one. */
  schedApiKeyDisabled: boolean;
}

const validationSchema = Yup.object().shape({
  portTimeZoneID: Yup.string().required(),
  startDate: DateValidation,
  cruiseLength: IntegerValidation,
});

export const CruiseSettingsForm = (props: CruiseSettingsFormProps) => {
  return (
    <Formik
      initialValues={props.initialValues}
      onSubmit={props.onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, dirty, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Voyage'}>
            <ShipCodePickerField
              name={'shipCode'}
              testID={'cruiseShipCode-button'}
              label={'Ship'}
              value={values.shipCode}
            />
            <DatePickerField name={'startDate'} testID={'cruiseStartDate-button'} />
            <TextField
              name={'cruiseLength'}
              testID={'cruiseLength-input'}
              label={'Cruise Length (in days)'}
              keyboardType={'number-pad'}
              inline={true}
            />
            <TextField name={'portTimeZoneID'} testID={'cruisePortTimeZone-input'} label={'Port Time Zone ID'} />
          </FormSection>
          <FormSection title={'Sched'}>
            <TextField name={'schedBaseUrl'} testID={'cruiseSchedUrl-input'} label={'Sched Base Url'} />
            <SecureTextField
              name={'schedApiKey'}
              testID={'cruiseSchedApiKey-input'}
              label={'Sched API Key'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
              textContentType={'none'}
              autoComplete={'off'}
              disabled={props.schedApiKeyDisabled}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!isValid || isSubmitting || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'cruiseSettingsSave-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
