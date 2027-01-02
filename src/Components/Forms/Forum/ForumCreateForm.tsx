import {Formik, type FormikHelpers, type FormikProps, useFormikContext} from 'formik';
import React, {useEffect, useState} from 'react';
import * as Yup from 'yup';

import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PrivilegedAccountRow} from '#src/Components/Forms/Fields/PrivilegedAccountRow';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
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
  const {isValid, dirty, isSubmitting} = useFormikContext<ForumThreadValues>();

  useElevationFieldSync('postAsModerator', 'postAsTwitarrTeam', 'postAsCommunitySupport');

  useEffect(() => {
    // Only consider the form valid if it's both valid AND has been touched
    onValidationChange?.(isValid && dirty);
  }, [isValid, dirty, onValidationChange]);

  return (
    <GroupedFormView>
      <DirtyDetectionField />
      <FormSection>
        <TextField name={'title'} testID={'forumCreateTitle-input'} label={'Title'} />
        <PrivilegedAccountRow testID={'forumCreatePostAs-button'} label={'Post as User'} disabled={isSubmitting} />
      </FormSection>
    </GroupedFormView>
  );
};

export const ForumCreateForm = ({onSubmit, formRef, onValidationChange}: ForumCreateFormProps) => {
  const {asPrivilegedUser} = useElevation();
  // Opens with the account the screen already posts as, so that alone is not an unsaved change. Read once: the form
  // takes new initial values as a reason to start over, which would throw the title away.
  const [initialValues] = useState<ForumThreadValues>(() => ({
    title: '',
    postAsModerator: asPrivilegedUser === PrivilegedUserAccounts.moderator,
    postAsTwitarrTeam: asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam,
    postAsCommunitySupport: asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport,
  }));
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
