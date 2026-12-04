import {Formik, type FormikHelpers, type FormikProps} from 'formik';
import * as Yup from 'yup';

import {StringChipsField} from '#src/Components/Forms/Fields/StringChipsField';
import {FormView} from '#src/Components/Forms/FormView';
import {SSIDValidation} from '#src/Libraries/ValidationSchema';
import type {BackgroundConnectionSettingsFormValues} from '#src/Types/FormValues';

const validationSchema = Yup.object().shape({
  wifiNetworkNames: Yup.array().of(SSIDValidation).min(0),
});

interface BackgroundConnectionSettingsFormProps {
  initialValues: BackgroundConnectionSettingsFormValues;
  onSubmit: (
    values: BackgroundConnectionSettingsFormValues,
    helpers: FormikHelpers<BackgroundConnectionSettingsFormValues>,
  ) => void;
  formikRef?: React.Ref<FormikProps<BackgroundConnectionSettingsFormValues>>;
  disabled?: boolean;
}

export const BackgroundConnectionSettingsForm = ({
  initialValues,
  onSubmit,
  formikRef,
  disabled,
}: BackgroundConnectionSettingsFormProps) => {
  return (
    <Formik innerRef={formikRef} initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit}) => (
        <FormView>
          <StringChipsField
            name={'wifiNetworkNames'}
            testID={'backgroundWifiNetworks-input'}
            label={'WiFi Networks'}
            helperText={
              'Names of the WiFi networks that the app must be connected to in order to enable the background worker.'
            }
            onAddValue={handleSubmit}
            onRemoveValue={handleSubmit}
            inputLabel={'Add new network'}
            disabled={disabled}
          />
        </FormView>
      )}
    </Formik>
  );
};
