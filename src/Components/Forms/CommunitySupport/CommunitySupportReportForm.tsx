import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PersonField} from '#src/Components/Forms/Fields/PersonField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {CommunitySupportReportIntent} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportIntentHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {
  COMMUNITY_SUPPORT_CABIN_MAX,
  COMMUNITY_SUPPORT_DESCRIPTION_MAX,
  COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX,
  COMMUNITY_SUPPORT_LOCATION_MAX,
  COMMUNITY_SUPPORT_MEMBER_NAME_MAX,
  COMMUNITY_SUPPORT_OUTCOME_MAX,
  COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX,
  COMMUNITY_SUPPORT_SUBJECT_NAME_MAX,
  COMMUNITY_SUPPORT_TIME_MAX,
  getPersonPlainText,
} from '#src/Libraries/CommunitySupport/CommunitySupportForm';
import type {CommunitySupportReportFormValues} from '#src/Types/FormValues';

interface CommunitySupportReportFormProps {
  initialValues: CommunitySupportReportFormValues;
  /**
   * Handles the submit. Must be `async` and `await` its mutation, so Formik keeps `isSubmitting`
   * (and with it the button) disabled for the whole request.
   */
  onSubmit: (
    values: CommunitySupportReportFormValues,
    helpers: FormikHelpers<CommunitySupportReportFormValues>,
  ) => Promise<void>;
}

const intentChoices = [CommunitySupportReportIntent.followUp, CommunitySupportReportIntent.infoOnly];

const requiredText = (label: string, max: number) =>
  Yup.string().trim().max(max, `${label} has a ${max} character limit.`).required(`${label} is required.`);

/**
 * A person field's limit applies to what the user sees, not to the longer mention markup behind it.
 */
const personText = (label: string, max: number) =>
  Yup.string().test(
    'personLength',
    `${label} has a ${max} character limit.`,
    value => getPersonPlainText(value ?? '').length <= max,
  );

const validationSchema = Yup.object().shape({
  memberName: requiredText('Your name', COMMUNITY_SUPPORT_MEMBER_NAME_MAX),
  reporter: personText('The reporter', COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX),
  reporterCabin: Yup.string().max(COMMUNITY_SUPPORT_CABIN_MAX),
  subject: personText('The person the report is about', COMMUNITY_SUPPORT_SUBJECT_NAME_MAX),
  experienceTime: requiredText('When it happened', COMMUNITY_SUPPORT_TIME_MAX),
  experienceLocation: requiredText('Where it happened', COMMUNITY_SUPPORT_LOCATION_MAX),
  experienceDescription: requiredText('A description', COMMUNITY_SUPPORT_DESCRIPTION_MAX),
  preferredOutcome: Yup.string().max(COMMUNITY_SUPPORT_OUTCOME_MAX),
  livedExperiences: Yup.string().max(COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX),
});

/**
 * Form for filing a Community Support report: who is reporting and who it is about, what the reporter
 * wants done, and what happened. Follows the website's report form, grouped much as the report's detail screen is.
 */
export const CommunitySupportReportForm = ({initialValues, onSubmit}: CommunitySupportReportFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField
              name={'memberName'}
              testID={'communitySupportMemberName-input'}
              label={'Your name'}
              autoCapitalize={'words'}
              maxLength={COMMUNITY_SUPPORT_MEMBER_NAME_MAX}
            />
          </FormSection>
          <FormSection title={'Reporter'}>
            <PersonField
              name={'reporter'}
              testID={'communitySupportReporter-input'}
              label={'Reporter (optional)'}
              helperText={'Type @ to pick their account, or just type a name.'}
            />
            <TextField
              name={'reporterCabin'}
              testID={'communitySupportReporterCabin-input'}
              label={'Cabin number (optional)'}
              inline={true}
              maxLength={COMMUNITY_SUPPORT_CABIN_MAX}
            />
          </FormSection>
          <FormSection title={'About'}>
            <PersonField
              name={'subject'}
              testID={'communitySupportSubject-input'}
              label={'Who is the report about? (optional)'}
              helperText={'Type @ to pick their account, or just type a name.'}
            />
          </FormSection>
          <FormSection title={'Details'}>
            <BooleanField
              name={'reporterExperienced'}
              testID={'communitySupportExperienced-switch'}
              label={'The reporter experienced this themselves'}
            />
            <BooleanField
              name={'reporterWitnessed'}
              testID={'communitySupportWitnessed-switch'}
              label={'The reporter witnessed this happen to someone else'}
            />
            <PickerField<CommunitySupportReportIntent>
              name={'intent'}
              testID={'communitySupportIntent-picker'}
              label={'What does the reporter want?'}
              value={values.intent}
              choices={intentChoices}
              getTitle={intent => (intent ? CommunitySupportReportIntentHelpers.getLabel(intent) : 'Select')}
            />
            <BooleanField
              name={'mayContact'}
              testID={'communitySupportMayContact-switch'}
              label={'JoCo Cruise may contact the reporter about this'}
            />
          </FormSection>
          <FormSection title={'When and where'}>
            <TextField
              name={'experienceTime'}
              testID={'communitySupportTime-input'}
              label={'Date and time of the experience'}
              autoCapitalize={'sentences'}
              maxLength={COMMUNITY_SUPPORT_TIME_MAX}
              infoText={'For example, "Tuesday night, around 10pm".'}
            />
            <TextField
              name={'experienceLocation'}
              testID={'communitySupportLocation-input'}
              label={'Where did this happen?'}
              autoCapitalize={'sentences'}
              maxLength={COMMUNITY_SUPPORT_LOCATION_MAX}
            />
          </FormSection>
          <FormSection title={'Narrative'}>
            <TextField
              name={'experienceDescription'}
              testID={'communitySupportDescription-input'}
              label={'Describe the experience'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={6}
              maxLength={COMMUNITY_SUPPORT_DESCRIPTION_MAX}
            />
            <TextField
              name={'preferredOutcome'}
              testID={'communitySupportOutcome-input'}
              label={'Preferred outcome (optional)'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={3}
              maxLength={COMMUNITY_SUPPORT_OUTCOME_MAX}
            />
            <TextField
              name={'livedExperiences'}
              testID={'communitySupportLivedExperiences-input'}
              label={'Lived experiences (optional)'}
              infoText={'Anything the team should know about the people involved.'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={3}
              maxLength={COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid || !dirty}
              isLoading={isSubmitting}
              onPress={() => handleSubmit()}
              buttonText={'Submit'}
              testID={'communitySupportSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
