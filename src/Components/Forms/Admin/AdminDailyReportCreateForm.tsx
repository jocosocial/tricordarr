import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DAILY_REPORT_MAX_TITLE_LENGTH} from '#src/Libraries/DailyReport';
import type {AdminDailyReportCreateFormValues} from '#src/Types/FormValues';

interface AdminDailyReportCreateFormProps {
  initialValues: AdminDailyReportCreateFormValues;
  onSubmit: (
    values: AdminDailyReportCreateFormValues,
    helpers: FormikHelpers<AdminDailyReportCreateFormValues>,
  ) => void | Promise<void>;
}

const validationSchema = Yup.object().shape({
  title: Yup.string().max(
    DAILY_REPORT_MAX_TITLE_LENGTH,
    `Title is limited to ${DAILY_REPORT_MAX_TITLE_LENGTH} characters`,
  ),
});

/**
 * Form for drafting a daily report: an optional title and either the server's default period or a custom one.
 */
export const AdminDailyReportCreateForm = ({initialValues, onSubmit}: AdminDailyReportCreateFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'title'}
              testID={'dailyReportTitle-field'}
              label={'Title'}
              maxLength={DAILY_REPORT_MAX_TITLE_LENGTH}
              placeholder={'Defaults to the weekday'}
              infoText={'Leave blank to use the weekday the period ends on, such as Monday.'}
            />
          </FormSection>
          <FormSection title={'Reporting Period'}>
            <BooleanField
              name={'customPeriod'}
              testID={'dailyReportCustomPeriod-switch'}
              label={'Custom reporting period'}
              helperText={
                'Off uses the default: the 24 hours ending at the most recent daily cutoff time. A period can be up to 7 days. Times are ship time.'
              }
            />
          </FormSection>
          {values.customPeriod && (
            <>
              <FormSection title={'Start'}>
                <DatePickerField name={'startDate'} testID={'dailyReportStartDate-button'} label={'Start Date'} />
                <TimePickerField name={'startTime'} testID={'dailyReportStartTime-button'} />
              </FormSection>
              <FormSection title={'End'}>
                <DatePickerField name={'endDate'} testID={'dailyReportEndDate-button'} label={'End Date'} />
                <TimePickerField name={'endTime'} testID={'dailyReportEndTime-button'} />
              </FormSection>
            </>
          )}
          <FormView>
            <PrimaryActionButton
              testID={'dailyReportCreate-button'}
              buttonText={'Draft Report'}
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
