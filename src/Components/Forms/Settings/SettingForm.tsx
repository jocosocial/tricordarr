import {Formik, type FormikHelpers} from 'formik';
import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import type {RNInputModeOptions} from '#src/Types';
import type {SettingFormValues} from '#src/Types/FormValues';

interface SettingFormProps {
  value: string;
  onSave: (values: SettingFormValues, formikHelpers: FormikHelpers<SettingFormValues>) => void;
  validationSchema?: Object;
  inputMode?: RNInputModeOptions;
}

export const SettingForm = ({value, onSave, validationSchema, inputMode}: SettingFormProps) => {
  const initialFormValues: SettingFormValues = {
    settingValue: value,
  };
  return (
    <Formik enableReinitialize initialValues={initialFormValues} onSubmit={onSave} validationSchema={validationSchema}>
      {({values, handleSubmit, isSubmitting}) => (
        <FormView>
          <TextField name={'settingValue'} testID={'settingValue-input'} inputMode={inputMode} />
          <PrimaryActionButton
            onPress={handleSubmit}
            buttonText={'Save'}
            disabled={values.settingValue === initialFormValues.settingValue || isSubmitting}
            isLoading={isSubmitting}
            testID={'settingSave-button'}
            keyboardSubmit={true}
          />
        </FormView>
      )}
    </Formik>
  );
};
