import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import {TextInput} from 'react-native-paper';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {ShipCodePickerField} from '#src/Components/Forms/Fields/ShipCodePickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {AppIcons} from '#src/Enums/Icons';
import {alertClearSchedApiKey} from '#src/Libraries/Alerts/SettingsAlerts';
import {createLogger} from '#src/Libraries/Logger';
import {DateValidation, IntegerValidation} from '#src/Libraries/ValidationSchema';
import type {CruiseSettingsFormValues} from '#src/Types/FormValues';

const logger = createLogger('CruiseSettingsForm.tsx');

interface CruiseSettingsFormProps {
  initialValues: CruiseSettingsFormValues;
  onSubmit: (values: CruiseSettingsFormValues, helpers: FormikHelpers<CruiseSettingsFormValues>) => void;
  /** Removes the stored Sched API key. The form asks the user to confirm before calling it. */
  onClearSchedApiKey: () => Promise<void>;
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
      {({handleSubmit, isSubmitting, isValid, dirty, values, setFieldValue}) => (
        <FormView>
          <DirtyDetectionField />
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
          />
          <TextField name={'portTimeZoneID'} testID={'cruisePortTimeZone-input'} label={'Port Time Zone ID'} />
          <TextField name={'schedBaseUrl'} testID={'cruiseSchedUrl-input'} label={'Sched Base Url'} />
          <TextField
            name={'schedApiKey'}
            testID={'cruiseSchedApiKey-input'}
            label={'Sched API Key'}
            secureTextEntry={true}
            autoCapitalize={'none'}
            autoCorrect={false}
            spellCheck={false}
            textContentType={'none'}
            autoComplete={'off'}
            disabled={props.schedApiKeyDisabled}
            infoText={
              props.schedApiKeyDisabled
                ? 'Sign in to store a Sched API key.'
                : 'Optional. Stored only on this device. Lets this device fetch the schedule from Sched for the server.'
            }
            right={
              values.schedApiKey && !props.schedApiKeyDisabled ? (
                <TextInput.Icon
                  icon={AppIcons.close}
                  testID={'cruiseSchedApiKeyClear-button'}
                  onPress={() =>
                    alertClearSchedApiKey(() => {
                      props
                        .onClearSchedApiKey()
                        .then(() => setFieldValue('schedApiKey', ''))
                        .catch(() => logger.error('Failed to clear the Sched API key.'));
                    })
                  }
                />
              ) : undefined
            }
          />
          <PrimaryActionButton
            disabled={!isValid || isSubmitting || !dirty}
            isLoading={isSubmitting}
            onPress={handleSubmit}
            buttonText={'Save'}
            testID={'cruiseSettingsSave-button'}
          />
        </FormView>
      )}
    </Formik>
  );
};
