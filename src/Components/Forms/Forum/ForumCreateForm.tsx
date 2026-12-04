import {Formik, type FormikHelpers, type FormikProps, useFormikContext} from 'formik';
import React, {useEffect} from 'react';
import * as Yup from 'yup';

import {PrivilegedAccountButtons} from '#src/Components/Buttons/SegmentedButtons/PrivilegedAccountButtons';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {useElevationFieldSync} from '#src/Hooks/Elevation/useElevationFieldSync';
import {InfoStringValidation} from '#src/Libraries/ValidationSchema';
import type {ForumThreadValues} from '#src/Types/FormValues';

interface ForumCreateFormProps {
  onSubmit: (values: ForumThreadValues, formikBag: FormikHelpers<ForumThreadValues>) => void;
  formRef: React.RefObject<FormikProps<ForumThreadValues> | null>;
  onValidationChange?: (isValid: boolean) => void;
}

const validationSchema = Yup.object().shape({
  title: InfoStringValidation,
});

interface InnerFormProps {
  onValidationChange?: (isValid: boolean) => void;
}

const InnerForm = ({onValidationChange}: InnerFormProps) => {
  const {isValid, dirty} = useFormikContext<ForumThreadValues>();

  useElevationFieldSync('postAsModerator', 'postAsTwitarrTeam', 'postAsCommunitySupport');

  useEffect(() => {
    // Only consider the form valid if it's both valid AND has been touched
    onValidationChange?.(isValid && dirty);
  }, [isValid, dirty, onValidationChange]);

  return (
    <FormView>
      <DirtyDetectionField />
      <TextField name={'title'} testID={'forumCreateTitle-input'} label={'Title'} />
      <PrivilegedAccountButtons testIDPrefix={'forumCreatePostAs'} label={'Post as User'} />
    </FormView>
  );
};

export const ForumCreateForm = ({onSubmit, formRef, onValidationChange}: ForumCreateFormProps) => {
  const initialValues: ForumThreadValues = {
    title: '',
    postAsModerator: false,
    postAsTwitarrTeam: false,
    postAsCommunitySupport: false,
  };
  return (
    <Formik
      innerRef={formRef}
      enableReinitialize={true}
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}>
      <InnerForm onValidationChange={onValidationChange} />
    </Formik>
  );
};
