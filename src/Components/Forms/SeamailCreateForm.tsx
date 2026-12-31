import {Formik, type FormikHelpers, type FormikProps, useFormikContext} from 'formik';
import React, {useEffect} from 'react';
import * as Yup from 'yup';

import {PrivilegedAccountButtons} from '#src/Components/Buttons/SegmentedButtons/PrivilegedAccountButtons';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UserChipsField} from '#src/Components/Forms/Fields/UserChipsField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {FezType} from '#src/Enums/FezType';
import {useElevationFieldSync} from '#src/Hooks/Elevation/useElevationFieldSync';
import type {UserHeader} from '#src/Structs/ControllerStructs';
import type {SeamailFormValues} from '#src/Types/FormValues';

interface SeamailCreateFormProps {
  onSubmit: (values: SeamailFormValues, formikBag: FormikHelpers<SeamailFormValues>) => void;
  formRef: React.RefObject<FormikProps<SeamailFormValues> | null>;
  initialValues: SeamailFormValues;
  onValidationChange?: (isValid: boolean) => void;
  /** Called with the participant list on mount and whenever it changes. */
  onParticipantsChange?: (users: UserHeader[]) => void;
  showPostAsOptions?: boolean;
}

const validationSchema = Yup.object().shape({
  initialUsers: Yup.array().min(1, 'Add at least one participant.'),
  title: Yup.string().required('Subject cannot be empty.'),
});

interface InnerSeamailCreateFormProps {
  onValidationChange?: (isValid: boolean) => void;
  onParticipantsChange?: (users: UserHeader[]) => void;
  showPostAsOptions?: boolean;
}

/**
 * The Seamail's own fields, inside the form's Formik context.
 */
const InnerSeamailCreateForm = ({
  onValidationChange,
  onParticipantsChange,
  showPostAsOptions = true,
}: InnerSeamailCreateFormProps) => {
  const {values, setFieldValue, isValid, dirty} = useFormikContext<SeamailFormValues>();

  useElevationFieldSync('createdByModerator', 'createdByTwitarrTeam', 'createdByCommunitySupport');

  useEffect(() => {
    // Only consider the form valid if it's both valid AND has been touched
    onValidationChange?.(isValid && dirty);
  }, [isValid, dirty, onValidationChange]);

  useEffect(() => {
    onParticipantsChange?.(values.initialUsers);
  }, [values.initialUsers, onParticipantsChange]);

  return (
    <GroupedFormView>
      <DirtyDetectionField />
      <FormSection>
        <UserChipsField
          name={'initialUsers'}
          testID={'seamailCreateParticipants-input'}
          label={'Participants'}
          minCount={1}
        />
        <TextField name={'title'} testID={'seamailCreateTitle-input'} label={'Subject'} />
        <BooleanField
          name={'fezType'}
          testID={'seamailCreateOpen-switch'}
          label={'Open Chat'}
          helperText={'Allows you to add or remove users later.'}
          onPress={() => setFieldValue('fezType', values.fezType === FezType.open ? FezType.closed : FezType.open)}
          value={values.fezType === FezType.open}
        />
        {showPostAsOptions && <PrivilegedAccountButtons testIDPrefix={'seamailCreatePostAs'} label={'Post as User'} />}
      </FormSection>
    </GroupedFormView>
  );
};

/**
 * The participants, subject and type of a new Seamail.
 */
export const SeamailCreateForm = ({
  onSubmit,
  formRef,
  initialValues,
  onValidationChange,
  onParticipantsChange,
  showPostAsOptions,
}: SeamailCreateFormProps) => {
  return (
    <Formik
      innerRef={formRef}
      enableReinitialize={true}
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}>
      <InnerSeamailCreateForm
        onValidationChange={onValidationChange}
        onParticipantsChange={onParticipantsChange}
        showPostAsOptions={showPostAsOptions}
      />
    </Formik>
  );
};
