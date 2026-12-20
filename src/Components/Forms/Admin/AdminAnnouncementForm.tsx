import {Formik, type FormikHelpers} from 'formik';
import React, {useMemo} from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AnnouncementPostAsButtons} from '#src/Components/Buttons/SegmentedButtons/AnnouncementPostAsButtons';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {ShipTimePickerField} from '#src/Components/Forms/Fields/ShipTimePickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {isDisplayUntilInTheFuture} from '#src/Libraries/Admin/AdminDateTime';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import type {ShipZones} from '#src/Libraries/Time/ShipTime';
import {DateValidation} from '#src/Libraries/ValidationSchema';
import type {AdminAnnouncementFormValues} from '#src/Types/FormValues';

interface AdminAnnouncementFormProps {
  initialValues: AdminAnnouncementFormValues;
  onSubmit: (values: AdminAnnouncementFormValues, helpers: FormikHelpers<AdminAnnouncementFormValues>) => void;
  buttonText: string;
  showPostAsOptions?: boolean;
}

/**
 * The form's validation. The display-until wall clock is checked against now on the ship's clocks, so it needs the zone
 * table.
 */
const buildValidationSchema = (zones: ShipZones) =>
  Yup.object().shape({
    text: Yup.string().required('Text cannot be empty').max(2000, 'Announcement text has a 2000 char limit'),
    displayUntilDate: DateValidation.test(
      'future-displayUntil',
      'Display until must be in the future.',
      function (date) {
        return isDisplayUntilInTheFuture(
          date,
          (this.parent as AdminAnnouncementFormValues).displayUntilTime,
          zones,
          getCorrectedNow(),
        );
      },
    ),
    displayUntilTime: Yup.object({
      hours: Yup.number().required(),
      minutes: Yup.number().required(),
    }).test('future-displayUntil', 'Display until must be in the future.', function (time) {
      return isDisplayUntilInTheFuture(
        (this.parent as AdminAnnouncementFormValues).displayUntilDate,
        time,
        zones,
        getCorrectedNow(),
      );
    }),
  });

export const AdminAnnouncementForm = ({
  initialValues,
  onSubmit,
  buttonText,
  showPostAsOptions,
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
        <FormView>
          <DirtyDetectionField />
          <TextField
            name={'text'}
            testID={'announcementText-field'}
            label={'Announcement'}
            multiline={true}
            numberOfLines={6}
          />
          <DatePickerField name={'displayUntilDate'} testID={'announcementDate-button'} label={'Display Until'} />
          <ShipTimePickerField
            name={'displayUntilTime'}
            dateName={'displayUntilDate'}
            testID={'announcementTime-button'}
          />
          {showPostAsOptions && <AnnouncementPostAsButtons name={'postAsUser'} label={'Post as User'} />}
          <PrimaryActionButton
            testID={'announcementSave-button'}
            buttonText={buttonText}
            onPress={handleSubmit}
            disabled={!isValid || isSubmitting || !dirty}
            isLoading={isSubmitting}
          />
        </FormView>
      )}
    </Formik>
  );
};
