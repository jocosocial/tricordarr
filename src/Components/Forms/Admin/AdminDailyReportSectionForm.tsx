import {Formik, type FormikHelpers} from 'formik';
import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DAILY_REPORT_MAX_SECTION_LENGTH} from '#src/Libraries/DailyReport';
import type {AdminDailyReportSectionFormValues} from '#src/Types/FormValues';

interface AdminDailyReportSectionFormProps {
  initialValues: AdminDailyReportSectionFormValues;
  onSubmit: (
    values: AdminDailyReportSectionFormValues,
    helpers: FormikHelpers<AdminDailyReportSectionFormValues>,
  ) => void | Promise<void>;
  /** Heading of the section being edited. */
  label: string;
  /** Says whether the server drafted the section or a person writes it. */
  hint: string;
}

/**
 * Form for the text of one daily report section.
 */
export const AdminDailyReportSectionForm = ({
  initialValues,
  onSubmit,
  label,
  hint,
}: AdminDailyReportSectionFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit}>
      {({handleSubmit, isSubmitting}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'text'}
              testID={'dailyReportSection-field'}
              label={label}
              multiline={true}
              numberOfLines={12}
              maxLength={DAILY_REPORT_MAX_SECTION_LENGTH}
              infoText={hint}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'dailyReportSectionSave-button'}
              keyboardSubmit={true}
              buttonText={'Save'}
              onPress={handleSubmit}
              disabled={isSubmitting}
              isLoading={isSubmitting}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
