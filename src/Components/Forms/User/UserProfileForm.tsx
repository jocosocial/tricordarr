import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {EmailTextField} from '#src/Components/Forms/Fields/EmailTextField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import type {DinnerTeam} from '#src/Enums/DinnerTeam';
import {DinnerTeamHelpers} from '#src/Helpers/Enums/DinnerTeamHelpers';
import {EmailValidation, RoomNumberValidation} from '#src/Libraries/ValidationSchema';
import type {UserProfileFormValues} from '#src/Types/FormValues';

interface UserProfileFormProps {
  onSubmit: (values: UserProfileFormValues, helpers: FormikHelpers<UserProfileFormValues>) => void;
  initialValues: UserProfileFormValues;
}

const validationSchema = Yup.object().shape({
  email: EmailValidation,
  roomNumber: RoomNumberValidation,
  displayName: Yup.string().optional().min(2).max(50),
  realName: Yup.string().optional().min(2).max(50),
  preferredPronoun: Yup.string().optional().min(2).max(50),
  homeLocation: Yup.string().optional().min(2).max(50),
  message: Yup.string().optional().min(4).max(80),
  about: Yup.string().optional().min(4).max(400),
  discordUsername: Yup.string().optional().min(2).max(50),
});

// https://formik.org/docs/guides/react-native
export const UserProfileForm = ({onSubmit, initialValues}: UserProfileFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'About you'}>
            <TextField
              name={'displayName'}
              testID={'userProfileDisplayName-input'}
              label={'Display Name'}
              autoCapitalize={'words'}
            />
            <TextField
              name={'realName'}
              testID={'userProfileRealName-input'}
              label={'Real Name'}
              autoCapitalize={'words'}
            />
            <TextField
              name={'preferredPronoun'}
              testID={'userProfilePronouns-input'}
              label={'Pronouns'}
              autoCapitalize={'none'}
              autoCorrect={false}
              spellCheck={false}
            />
            <TextField
              name={'homeLocation'}
              testID={'userProfileHomeLocation-input'}
              label={'Home Location'}
              autoCapitalize={'words'}
            />
          </FormSection>
          <FormSection title={'On board'}>
            <TextField
              name={'roomNumber'}
              testID={'userProfileCabin-input'}
              label={'Cabin Number'}
              autoCapitalize={'words'}
              keyboardType={'numeric'}
              inline={true}
            />
            <PickerField
              name={'dinnerTeam'}
              testID={'userProfileDinnerTeam-button'}
              label={'Dinner Team'}
              value={values.dinnerTeam}
              choices={['red', 'gold', 'sro', '']}
              getTitle={value => DinnerTeamHelpers.getLabel(value as DinnerTeam)}
            />
          </FormSection>
          <FormSection title={'Contact'}>
            <UsernameTextField
              name={'discordUsername'}
              testID={'userProfileDiscord-input'}
              label={'Discord Username'}
            />
            <EmailTextField name={'email'} testID={'userProfileEmail-input'} label={'Email'} />
          </FormSection>
          <FormSection title={'On your profile'}>
            <TextField
              name={'message'}
              testID={'userProfileWelcome-input'}
              label={'Welcome Message'}
              autoCapitalize={'sentences'}
            />
            <TextField
              name={'about'}
              testID={'userProfileAbout-input'}
              label={'About'}
              autoCapitalize={'sentences'}
              multiline={true}
              numberOfLines={3}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={!isValid || isSubmitting}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={'Save'}
              testID={'userProfileSave-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
