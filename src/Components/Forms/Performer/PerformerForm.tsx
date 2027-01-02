import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AvatarImageField} from '#src/Components/Forms/Fields/AvatarImageField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UrlTextField} from '#src/Components/Forms/Fields/UrlTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {isYearList} from '#src/Libraries/Performer/PerformerForm';
import {OptionalBioStringValidation, OptionalURLValidation} from '#src/Libraries/ValidationSchema';
import type {PerformerFormValues} from '#src/Types/FormValues';

interface PerformerFormProps {
  initialValues: PerformerFormValues;
  onSubmit: (values: PerformerFormValues, helpers: FormikHelpers<PerformerFormValues>) => Promise<void>;
  buttonText: string;
  /**
   * Whose profile it is. `self` is a shadow event organizer's own. `official` and `shadow` are any performer's, edited by
   * TwitarrTeam, which adds the fields the organizers' form leaves out.
   */
  variant: 'self' | 'official' | 'shadow';
  /** Explains what saving under a name does, for a performer that doesn't exist yet. */
  nameInfoText?: string;
  /** Set while another write to the same performer, such as deleting it, is running. */
  disabled?: boolean;
}

/** The longest bio TwitarrTeam may write, as on the website. Organizers get less. */
const TEAM_BIO_MAX_LENGTH = 20000;

const selfValidationSchema = Yup.object().shape({
  name: Yup.string().trim().required('Name is required.'),
  bio: OptionalBioStringValidation,
});

const teamValidationSchema = selfValidationSchema.shape({
  bio: Yup.string().max(TEAM_BIO_MAX_LENGTH).optional(),
  website: OptionalURLValidation,
  facebookURL: OptionalURLValidation,
  xURL: OptionalURLValidation,
  instagramURL: OptionalURLValidation,
  youtubeURL: OptionalURLValidation,
  yearsAttended: Yup.string().test(
    'years',
    'Enter four-digit years, separated by commas.',
    value => value === undefined || isYearList(value),
  ),
});

/**
 * The form for a performer's profile. Only fields that are shown are validated, so a bad value in a hidden one can't
 * block saving without saying why.
 */
export const PerformerForm = ({
  initialValues,
  onSubmit,
  buttonText,
  variant,
  nameInfoText,
  disabled = false,
}: PerformerFormProps) => {
  const isTeam = variant !== 'self';

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={isTeam ? teamValidationSchema : selfValidationSchema}>
      {({handleSubmit, isSubmitting, isValid, dirty, values}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Photo'}>
            <AvatarImageField<PerformerFormValues>
              name={'photo'}
              testIDPrefix={'performer'}
              imageData={values.photo}
              disableDelete={!values.photo.image && !values.photo.filename}
            />
          </FormSection>
          <FormSection title={'Profile'}>
            <TextField
              name={'name'}
              testID={'performerName-input'}
              label={'Name'}
              autoCapitalize={'words'}
              infoText={nameInfoText}
            />
            <TextField
              name={'pronouns'}
              testID={'performerPronouns-input'}
              label={'Pronouns'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
            />
            <TextField
              name={'organization'}
              testID={'performerOrganization-input'}
              label={'Organization'}
              autoCapitalize={'words'}
            />
            <TextField name={'title'} testID={'performerTitle-input'} label={'Title'} autoCapitalize={'words'} />
            <TextField
              name={'bio'}
              testID={'performerBio-input'}
              label={'Bio'}
              autoCapitalize={'sentences'}
              numberOfLines={isTeam ? 6 : 3}
              multiline={true}
              infoText={'You can use Markdown.'}
            />
          </FormSection>
          {isTeam && (
            <>
              <FormSection title={'Links'}>
                <UrlTextField name={'website'} testID={'performerWebsite-input'} label={'Website'} />
                <UrlTextField name={'xURL'} testID={'performerX-input'} label={'X'} />
                <UrlTextField name={'facebookURL'} testID={'performerFacebook-input'} label={'Facebook'} />
                <UrlTextField name={'instagramURL'} testID={'performerInstagram-input'} label={'Instagram'} />
                <UrlTextField name={'youtubeURL'} testID={'performerYoutube-input'} label={'YouTube'} />
              </FormSection>
              <FormSection title={'Cruise'}>
                <TextField
                  name={'yearsAttended'}
                  testID={'performerYears-input'}
                  label={'Years Attended'}
                  keyboardType={'numbers-and-punctuation'}
                  infoText={'Separate years with commas. Include the current cruise.'}
                />
                {variant === 'official' && (
                  <TextField
                    name={'alternativeNames'}
                    testID={'performerAlternativeNames-input'}
                    label={'Alternative Names'}
                    autoCapitalize={'words'}
                    autoCorrect={false}
                    spellCheck={false}
                    infoText={
                      'Other names spreadsheets may list this performer under, separated by commas. Used to match them during imports.'
                    }
                  />
                )}
              </FormSection>
            </>
          )}
          <FormView>
            <PrimaryActionButton
              disabled={disabled || isSubmitting || !isValid || !dirty}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={buttonText}
              testID={'performerSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
