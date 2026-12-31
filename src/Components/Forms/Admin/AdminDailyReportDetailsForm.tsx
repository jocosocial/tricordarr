import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DAILY_REPORT_MAX_TITLE_LENGTH} from '#src/Libraries/DailyReport';
import type {AdminDailyReportDetailsFormValues} from '#src/Types/FormValues';

interface AdminDailyReportDetailsFormProps {
  initialValues: AdminDailyReportDetailsFormValues;
  onSubmit: (
    values: AdminDailyReportDetailsFormValues,
    helpers: FormikHelpers<AdminDailyReportDetailsFormValues>,
  ) => void | Promise<void>;
}

const validationSchema = Yup.object().shape({
  title: Yup.string()
    .trim()
    .required('Title is required')
    .max(DAILY_REPORT_MAX_TITLE_LENGTH, `Title is limited to ${DAILY_REPORT_MAX_TITLE_LENGTH} characters`),
});

/**
 * Form for a daily report's title and reporting period.
 */
export const AdminDailyReportDetailsForm = ({initialValues, onSubmit}: AdminDailyReportDetailsFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'title'}
              testID={'dailyReportTitle-field'}
              label={'Title'}
              maxLength={DAILY_REPORT_MAX_TITLE_LENGTH}
              infoText={
                'Times are ship time. Changing the period does not redraft the report. Regenerate the drafted sections afterwards to measure the new period.'
              }
            />
          </FormSection>
          <FormSection title={'Start'}>
            <DatePickerField name={'startDate'} testID={'dailyReportStartDate-button'} label={'Start Date'} />
            <TimePickerField name={'startTime'} testID={'dailyReportStartTime-button'} />
          </FormSection>
          <FormSection title={'End'}>
            <DatePickerField name={'endDate'} testID={'dailyReportEndDate-button'} label={'End Date'} />
            <TimePickerField name={'endTime'} testID={'dailyReportEndTime-button'} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'dailyReportDetailsSave-button'}
              buttonText={'Save'}
              onPress={handleSubmit}
              disabled={!isValid || isSubmitting}
              isLoading={isSubmitting}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
