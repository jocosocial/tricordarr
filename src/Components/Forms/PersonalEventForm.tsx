import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {DurationPickerField} from '#src/Components/Forms/Fields/DurationPickerField';
import {ShipTimePickerField} from '#src/Components/Forms/Fields/ShipTimePickerField';
import {SuggestedTextField} from '#src/Components/Forms/Fields/SuggestedTextField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UserChipsField} from '#src/Components/Forms/Fields/UserChipsField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {useUserLocationSuggestions} from '#src/Hooks/Events/useLocationSuggestions';
import {DateValidation, InfoStringValidation} from '#src/Libraries/ValidationSchema';
import type {FezFormValues} from '#src/Types/FormValues';

interface PersonalEventFormProps {
  onSubmit: (values: FezFormValues, helpers: FormikHelpers<FezFormValues>) => void | Promise<void>;
  initialValues: FezFormValues;
  buttonText?: string;
  create?: boolean;
  /**
   * Show the Unlisted switch. Defaults to `create`, since a new event can always pick its
   * visibility. On edit only the owner may change it: on a privateEvent directly, and on a
   * personalEvent by converting it (one-way) into a privateEvent. The server refuses a visibility
   * change from anyone else.
   */
  showVisibility?: boolean;
  /**
   * Show the Participants field. Defaults to `create`. On edit it's only meaningful for the owner
   * of a personalEvent, where adding anyone converts it into a privateEvent. In pre-registration
   * mode the field is shown but disabled, since other users can't be added yet.
   */
  showParticipants?: boolean;
  /**
   * Let the form be submitted without a change. For a form reopened from an unsent event, where the values
   * it opens with have never reached the server.
   */
  allowPristineSubmit?: boolean;
  /** For an edit, the zone the event reports: keeps the ship time label on the pass of a repeated hour it is on. */
  startTimeZoneID?: string;
}

const validationSchema = Yup.object().shape({
  title: InfoStringValidation,
  startDate: DateValidation,
  info: InfoStringValidation,
  location: InfoStringValidation,
});

export const PersonalEventForm = ({
  onSubmit,
  initialValues,
  buttonText = 'Save',
  create = true,
  showVisibility = create,
  showParticipants = create,
  allowPristineSubmit = false,
  startTimeZoneID,
}: PersonalEventFormProps) => {
  const locationSuggestions = useUserLocationSuggestions();
  const {preRegistrationMode} = usePreRegistration();

  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid, dirty, setFieldValue}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Details'}>
            <TextField name={'title'} testID={'personalEventTitle-input'} label={'Title'} />
            <TextField
              name={'info'}
              testID={'personalEventInfo-input'}
              label={'Info'}
              multiline={true}
              numberOfLines={3}
            />
            <SuggestedTextField
              name={'location'}
              testID={'personalEventLocation-input'}
              label={'Location'}
              autoCapitalize={'words'}
              suggestions={locationSuggestions}
            />
          </FormSection>
          <FormSection title={'When'}>
            <DatePickerField name={'startDate'} testID={'personalEventStartDate-button'} limitRange={true} />
            <ShipTimePickerField
              name={'startTime'}
              dateName={'startDate'}
              testID={'personalEventStartTime-button'}
              originalTimeZoneID={startTimeZoneID}
            />
            <DurationPickerField
              name={'duration'}
              testID={'personalEventDuration-button'}
              label={'Duration'}
              value={values.duration}
            />
          </FormSection>
          {(showParticipants || showVisibility) && (
            <FormSection title={'People'}>
              {showParticipants && (
                <UserChipsField
                  name={'initialUsers'}
                  testID={'personalEventParticipants-input'}
                  label={'Participants (Optional)'}
                  disabled={preRegistrationMode}
                  helperText={preRegistrationMode ? "You'll be able to invite others once we're on board." : undefined}
                />
              )}
              {showVisibility && (
                <BooleanField
                  name={'visibility'}
                  testID={'personalEventUnlisted-switch'}
                  label={'Unlisted'}
                  helperText={
                    preRegistrationMode
                      ? "Lets anyone with the link view and join this event. People won't be able to see or join it until we're on board."
                      : 'Lets anyone with the link view and join this event.'
                  }
                  onPress={() =>
                    setFieldValue(
                      'visibility',
                      values.visibility === FezVisibility.unlisted ? FezVisibility.private : FezVisibility.unlisted,
                    )
                  }
                  value={values.visibility === FezVisibility.unlisted}
                />
              )}
            </FormSection>
          )}
          <FormView>
            <PrimaryActionButton
              disabled={!values.title || isSubmitting || !isValid || !(dirty || allowPristineSubmit)}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={buttonText}
              testID={'personalEventSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
