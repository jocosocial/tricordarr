import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {DurationPickerField} from '#src/Components/Forms/Fields/DurationPickerField';
import {FezTypePickerField} from '#src/Components/Forms/Fields/FezTypePickerField';
import {ShipTimePickerField} from '#src/Components/Forms/Fields/ShipTimePickerField';
import {SuggestedTextField} from '#src/Components/Forms/Fields/SuggestedTextField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {usePublicLocationSuggestions} from '#src/Hooks/Events/useLocationSuggestions';
import {
  DateValidation,
  InfoStringValidation,
  IntegerValidation,
  LFGTypeValidation,
} from '#src/Libraries/ValidationSchema';
import type {FezFormValues} from '#src/Types/FormValues';

interface LfgFormProps {
  onSubmit: (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => void | Promise<void>;
  initialValues: FezFormValues;
  buttonText?: string;
  /**
   * Let the form be submitted without a change. For a form reopened from an unsent LFG, where the values
   * it opens with have never reached the server.
   */
  allowPristineSubmit?: boolean;
  /** For an edit, the zone the LFG reports: keeps the ship time label on the pass of a repeated hour it is on. */
  startTimeZoneID?: string;
}

const validationSchema = Yup.object().shape({
  title: InfoStringValidation,
  location: InfoStringValidation,
  info: InfoStringValidation,
  minCapacity: IntegerValidation.min(1).max(3),
  maxCapacity: IntegerValidation.min(1).max(3),
  fezType: LFGTypeValidation,
  startDate: DateValidation,
});

export const LfgForm = ({
  onSubmit,
  initialValues,
  buttonText = 'Create',
  allowPristineSubmit = false,
  startTimeZoneID,
}: LfgFormProps) => {
  const locationSuggestions = usePublicLocationSuggestions();
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid, dirty}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Details'}>
            <TextField name={'title'} testID={'lfgTitle-input'} label={'Title'} autoCapitalize={'words'} />
            <SuggestedTextField
              name={'location'}
              testID={'lfgLocation-input'}
              label={'Location'}
              autoCapitalize={'words'}
              suggestions={locationSuggestions}
            />
            <FezTypePickerField name={'fezType'} testID={'lfgType-button'} label={'Type'} value={values.fezType} />
            <TextField name={'info'} testID={'lfgInfo-input'} label={'Event Info'} multiline={true} numberOfLines={3} />
          </FormSection>
          <FormSection title={'When'}>
            <DatePickerField name={'startDate'} testID={'lfgStartDate-button'} limitRange={true} />
            <ShipTimePickerField
              name={'startTime'}
              dateName={'startDate'}
              testID={'lfgStartTime-button'}
              originalTimeZoneID={startTimeZoneID}
            />
            <DurationPickerField
              name={'duration'}
              testID={'lfgDuration-button'}
              label={'Duration'}
              value={values.duration}
            />
          </FormSection>
          <FormSection title={'Attendees'}>
            <TextField
              name={'minCapacity'}
              testID={'lfgMinCapacity-input'}
              label={'Minimum Attendees Needed'}
              inline={true}
              keyboardType={'numeric'}
            />
            <TextField
              name={'maxCapacity'}
              testID={'lfgMaxCapacity-input'}
              label={'Maximum Attendees Desired'}
              inline={true}
              keyboardType={'numeric'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!values.title || isSubmitting || !isValid || !(dirty || allowPristineSubmit)}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={buttonText}
              testID={'lfgSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
