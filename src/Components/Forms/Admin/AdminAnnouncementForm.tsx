import {Formik, type FormikHelpers} from 'formik';
import React, {useMemo} from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AnnouncementPostAsField} from '#src/Components/Forms/Fields/AnnouncementPostAsField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {ShipTimePickerField} from '#src/Components/Forms/Fields/ShipTimePickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import type {PostAsValue} from '#src/Libraries/Account/PostAsAccounts';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {pickerValuesToInstant, type ShipZones} from '#src/Libraries/Time/ShipTime';
import {DateValidation} from '#src/Libraries/ValidationSchema';
import type {AdminAnnouncementFormValues} from '#src/Types/FormValues';

interface AdminAnnouncementFormProps {
  initialValues: AdminAnnouncementFormValues;
  onSubmit: (values: AdminAnnouncementFormValues, helpers: FormikHelpers<AdminAnnouncementFormValues>) => void;
  buttonText: string;
  showPostAsOptions?: boolean;
  /** Told the account picked as the author, for the screen's banner. Must be stable. */
  onPostAsUserChange?: (value: PostAsValue) => void;
}

/**
 * The form's validation. The display-until wall clock is checked against now on the ship's clocks, so it needs the zone
 * table.
 */
const buildValidationSchema = (zones: ShipZones) => {
  const isInTheFuture = (date?: Date, time?: {hours: number; minutes: number}) =>
    !date || !time || pickerValuesToInstant({date, time}, zones).getTime() > getCorrectedNow().getTime();
  return Yup.object().shape({
    text: Yup.string().required('Text cannot be empty').max(2000, 'Announcement text has a 2000 char limit'),
    displayUntilDate: DateValidation.test(
      'future-displayUntil',
      'Display until must be in the future.',
      function (date) {
        return isInTheFuture(date, (this.parent as AdminAnnouncementFormValues).displayUntilTime);
      },
    ),
    displayUntilTime: Yup.object({
      hours: Yup.number().required(),
      minutes: Yup.number().required(),
    }).test('future-displayUntil', 'Display until must be in the future.', function (time) {
      return isInTheFuture((this.parent as AdminAnnouncementFormValues).displayUntilDate, time);
    }),
  });
};

export const AdminAnnouncementForm = ({
  initialValues,
  onSubmit,
  buttonText,
  showPostAsOptions,
  onPostAsUserChange,
}: AdminAnnouncementFormProps) => {
  const {zones} = useTimeZone();
  const validationSchema = useMemo(() => buildValidationSchema(zones), [zones]);
  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'text'}
              testID={'announcementText-field'}
              label={'Announcement'}
              multiline={true}
              numberOfLines={6}
            />
            {showPostAsOptions && (
              <AnnouncementPostAsField
                name={'postAsUser'}
                testID={'announcementPostAs-button'}
                label={'Post as User'}
                onValueChange={onPostAsUserChange}
              />
            )}
          </FormSection>
          <FormSection title={'Expiration'}>
            <DatePickerField name={'displayUntilDate'} testID={'announcementDate-button'} label={'Display Until'} />
            <ShipTimePickerField
              name={'displayUntilTime'}
              dateName={'displayUntilDate'}
              testID={'announcementTime-button'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'announcementSave-button'}
              buttonText={buttonText}
              onPress={handleSubmit}
              disabled={!isValid || isSubmitting || !dirty}
              isLoading={isSubmitting}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
