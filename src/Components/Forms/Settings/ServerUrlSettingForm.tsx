import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {UrlTextField} from '#src/Components/Forms/Fields/UrlTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {ServerChoices, type ServerUrlChoice} from '#src/Libraries/Network/ServerChoices';
import {completeServerUrl} from '#src/Libraries/ServerUrl';
import {ServerURLValidation} from '#src/Libraries/ValidationSchema';
import type {ServerUrlFormValues} from '#src/Types/FormValues';

interface ServerUrlFormProps {
  initialValues: ServerUrlFormValues;
  onSubmit: (values: ServerUrlFormValues, helpers: FormikHelpers<ServerUrlFormValues>) => void;
  disabled?: boolean;
}

const validationSchema = Yup.object().shape({
  serverUrl: ServerURLValidation,
});

/** Server picker and URL field. `onSubmit` gets the typed address already completed into a full URL. */
export const ServerUrlSettingForm = (props: ServerUrlFormProps) => {
  const onSubmit = (values: ServerUrlFormValues, helpers: FormikHelpers<ServerUrlFormValues>) =>
    props.onSubmit({...values, serverUrl: completeServerUrl(values.serverUrl)}, helpers);

  return (
    <Formik initialValues={props.initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({values, handleSubmit, isSubmitting, isValid, dirty, setFieldValue}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <PickerField<ServerUrlChoice>
              name={'serverChoice'}
              testID={'serverChoice-button'}
              label={'Server'}
              value={values.serverChoice}
              choices={ServerChoices.serverChoices}
              getTitle={c => c?.name || 'Unknown'}
              onSelect={c => {
                void setFieldValue('serverUrl', c?.serverUrl);
              }}
              disabled={props.disabled}
            />
            <UrlTextField
              name={'serverUrl'}
              testID={'serverUrl-input'}
              label={'URL'}
              disabled={values.serverChoice.name !== 'Other'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!isValid || isSubmitting || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'serverUrlSave-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
