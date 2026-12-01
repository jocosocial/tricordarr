import {Formik, FormikHelpers} from 'formik';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UserOrTextField} from '#src/Components/Forms/Fields/UserOrTextField';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommunitySupportReportIntent} from '#src/Enums/CommunitySupport';
import {
  COMMUNITY_SUPPORT_CABIN_MAX,
  COMMUNITY_SUPPORT_DESCRIPTION_MAX,
  COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX,
  COMMUNITY_SUPPORT_LOCATION_MAX,
  COMMUNITY_SUPPORT_MEMBER_NAME_MAX,
  COMMUNITY_SUPPORT_OUTCOME_MAX,
  COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX,
  COMMUNITY_SUPPORT_REPORTER_NAME_MAX,
  COMMUNITY_SUPPORT_SUBJECT_NAME_MAX,
  COMMUNITY_SUPPORT_TIME_MAX,
} from '#src/Libraries/CommunitySupport/CommunitySupportForm';
import {CommunitySupportReportFormValues} from '#src/Types/FormValues';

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

const validationSchema = Yup.object().shape({
  memberName: requiredText('Your name', COMMUNITY_SUPPORT_MEMBER_NAME_MAX),
  reporterName: Yup.string().max(COMMUNITY_SUPPORT_REPORTER_NAME_MAX),
  reporterHandleText: Yup.string().max(COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX),
  reporterCabin: Yup.string().max(COMMUNITY_SUPPORT_CABIN_MAX),
  subjectName: Yup.string().max(COMMUNITY_SUPPORT_SUBJECT_NAME_MAX),
  experienceTime: requiredText('When it happened', COMMUNITY_SUPPORT_TIME_MAX),
  experienceLocation: requiredText('Where it happened', COMMUNITY_SUPPORT_LOCATION_MAX),
  experienceDescription: requiredText('A description', COMMUNITY_SUPPORT_DESCRIPTION_MAX),
  preferredOutcome: Yup.string().max(COMMUNITY_SUPPORT_OUTCOME_MAX),
  livedExperiences: Yup.string().max(COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX),
});

/**
 * Form for filing a Community Support report: who is reporting and who it is about, what the reporter
 * wants done, and what happened. Follows the website's report form.
 */
export const CommunitySupportReportForm = ({initialValues, onSubmit}: CommunitySupportReportFormProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        picker: {
          ...commonStyles.paddingBottom,
        },
        buttons: {
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles],
  );

  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty, values}) => (
        <View>
          <DirtyDetectionField />
          <TextField
            name={'memberName'}
            testID={'communitySupportMemberName-input'}
            label={'Your name (Community Support member)'}
            autoCapitalize={'words'}
            maxLength={COMMUNITY_SUPPORT_MEMBER_NAME_MAX}
          />
          <TextField
            name={'reporterName'}
            testID={'communitySupportReporterName-input'}
            label={'Name of the reporter (optional)'}
            autoCapitalize={'words'}
            maxLength={COMMUNITY_SUPPORT_REPORTER_NAME_MAX}
          />
          <UserOrTextField
            userName={'reporterUser'}
            textName={'reporterHandleText'}
            testID={'communitySupportReporter'}
            label={"Reporter's Twitarr username (optional)"}
            textLabel={'Or type a handle (optional)'}
            maxLength={COMMUNITY_SUPPORT_REPORTER_HANDLE_MAX}
            helperText={'Pick the account if they have one, so the report is linked to it.'}
          />
          <TextField
            name={'reporterCabin'}
            testID={'communitySupportReporterCabin-input'}
            label={'Cabin number (optional)'}
            maxLength={COMMUNITY_SUPPORT_CABIN_MAX}
          />
          <UserOrTextField
            userName={'subjectUser'}
            textName={'subjectName'}
            testID={'communitySupportSubject'}
            label={'Who is the report about? (optional)'}
            textLabel={'Or type a name (optional)'}
            maxLength={COMMUNITY_SUPPORT_SUBJECT_NAME_MAX}
          />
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
            getTitle={intent => (intent ? CommunitySupportReportIntent.getLabel(intent) : 'Select')}
            viewStyle={styles.picker}
          />
          <BooleanField
            name={'mayContact'}
            testID={'communitySupportMayContact-switch'}
            label={'JoCo Cruise may contact the reporter about this'}
          />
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
            label={'Preferred resolution or outcome (optional)'}
            autoCapitalize={'sentences'}
            multiline={true}
            numberOfLines={3}
            maxLength={COMMUNITY_SUPPORT_OUTCOME_MAX}
          />
          <TextField
            name={'livedExperiences'}
            testID={'communitySupportLivedExperiences-input'}
            label={'Lived experiences the team should know about (optional)'}
            autoCapitalize={'sentences'}
            multiline={true}
            numberOfLines={3}
            maxLength={COMMUNITY_SUPPORT_LIVED_EXPERIENCES_MAX}
          />
          <View style={styles.buttons}>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid || !dirty}
              isLoading={isSubmitting}
              onPress={() => handleSubmit()}
              buttonText={'Submit'}
              testID={'communitySupportSubmit-button'}
            />
          </View>
        </View>
      )}
    </Formik>
  );
};
