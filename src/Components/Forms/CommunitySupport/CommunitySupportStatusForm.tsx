import {Formik, type FormikHelpers} from 'formik';
import React, {useMemo} from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {COMMUNITY_SUPPORT_NOTE_MAX} from '#src/Libraries/CommunitySupport/CommunitySupportForm';
import type {CommunitySupportStatusFormValues} from '#src/Types/FormValues';

interface CommunitySupportStatusFormProps {
  initialValues: CommunitySupportStatusFormValues;
  /** The report's current status, which can't be picked again: the server rejects a change to it. */
  currentStatus: CommunitySupportReportStatus;
  /**
   * Handles the submit. Must be `async` and `await` its mutation, so Formik keeps `isSubmitting`
   * (and with it the button) disabled for the whole request.
   */
  onSubmit: (
    values: CommunitySupportStatusFormValues,
    helpers: FormikHelpers<CommunitySupportStatusFormValues>,
  ) => Promise<void>;
}

const validationSchema = Yup.object().shape({
  note: Yup.string().max(COMMUNITY_SUPPORT_NOTE_MAX),
});

/**
 * Form for changing a report's status, with an optional note explaining why.
 */
export const CommunitySupportStatusForm = ({
  initialValues,
  currentStatus,
  onSubmit,
}: CommunitySupportStatusFormProps) => {
  const choices = useMemo(
    () => CommunitySupportReportStatusHelpers.all.filter(status => status !== currentStatus),
    [currentStatus],
  );

  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <PickerField<CommunitySupportReportStatus>
              name={'status'}
              testID={'communitySupportStatus-picker'}
              label={'New status'}
              value={values.status}
              choices={choices}
              getTitle={status => (status ? CommunitySupportReportStatusHelpers.getLabel(status) : 'Select')}
            />
            <TextField
              name={'note'}
              testID={'communitySupportNote-input'}
              label={'Note (optional)'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={3}
              maxLength={COMMUNITY_SUPPORT_NOTE_MAX}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid}
              isLoading={isSubmitting}
              onPress={() => handleSubmit()}
              buttonText={'Update'}
              testID={'communitySupportStatusSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
