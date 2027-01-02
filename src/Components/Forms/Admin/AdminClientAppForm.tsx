import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AvatarImageField} from '#src/Components/Forms/Fields/AvatarImageField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UrlTextField} from '#src/Components/Forms/Fields/UrlTextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';
import {HelperText} from '#src/Components/Text/HelperText';
import {SwiftarrClientApp} from '#src/Enums/AppFeatures';
import {SwiftarrClientAppHelpers} from '#src/Helpers/Enums/AppFeaturesHelpers';
import {ClientAppPlatformHelpers} from '#src/Helpers/Enums/ClientAppPlatformHelpers';
import type {AdminClientAppFormValues} from '#src/Types/FormValues';

interface AdminClientAppFormProps {
  initialValues: AdminClientAppFormValues;
  onSubmit: (values: AdminClientAppFormValues, helpers: FormikHelpers<AdminClientAppFormValues>) => Promise<void>;
  buttonText: string;
}

/** The known clients an app may be marked as. `all` and `unknown` are not clients. */
const SWIFTARR_CLIENT_CHOICES = [
  SwiftarrClientApp.swiftarr,
  SwiftarrClientApp.tricordarr,
  SwiftarrClientApp.kraken,
  SwiftarrClientApp.cruisemonkey,
  SwiftarrClientApp.rainbowmonkey,
  SwiftarrClientApp.tacobarr,
];

const getClientTitle = (client: SwiftarrClientApp | undefined) =>
  client ? SwiftarrClientAppHelpers.getLabel(client) : 'None';

// A path-only link such as "/" means "this server", so it is as valid as a full URL.
const linkValidation = Yup.string()
  .trim()
  .matches(/^(https?:\/\/\S+|\/\S*)$/, 'Must start with http://, https:// or /');

const validationSchema = Yup.object().shape({
  name: Yup.string().trim().required('Name is required'),
  developer: Yup.string().trim().required('Developer is required'),
  description: Yup.string().trim().required('Description is required'),
  links: Yup.object()
    .shape({
      web: linkValidation,
      ios: linkValidation,
      android: linkValidation,
      other: linkValidation,
    })
    .test('hasLink', 'At least one link is required', links =>
      Object.values(links ?? {}).some(link => typeof link === 'string' && link.trim() !== ''),
    ),
});

/**
 * Form for creating or editing a client app. Each platform has its own link field, which keeps a platform from being
 * listed twice; a blank one means the app isn't available there.
 */
export const AdminClientAppForm = ({initialValues, onSubmit, buttonText}: AdminClientAppFormProps) => {
  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, dirty, values, errors, touched}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Image'}>
            <AvatarImageField
              name={'image'}
              testIDPrefix={'clientApp'}
              imageData={values.image}
              disableDelete={!values.image.image && !values.image.filename}
            />
          </FormSection>
          <FormSection title={'Details'}>
            <TextField name={'name'} testID={'clientAppName-input'} label={'Name'} />
            <TextField name={'developer'} testID={'clientAppDeveloper-input'} label={'Developer'} />
            <TextField
              name={'sortName'}
              testID={'clientAppSortName-input'}
              label={'Sort Name'}
              infoText={'The list is sorted by this. Defaults to the name.'}
            />
            <TextField
              name={'description'}
              testID={'clientAppDescription-input'}
              label={'Description'}
              multiline={true}
              numberOfLines={4}
            />
          </FormSection>
          <FormSection title={'Links'}>
            {ClientAppPlatformHelpers.all.map(platform => (
              <UrlTextField
                key={platform}
                name={`links.${platform}`}
                testID={`clientAppLink${platform}-input`}
                label={`${ClientAppPlatformHelpers.getLabel(platform)} Link`}
              />
            ))}
            {touched.links && typeof errors.links === 'string' && (
              <GroupContentRow>
                <HelperText type={'error'} padding={'none'}>
                  {errors.links}
                </HelperText>
              </GroupContentRow>
            )}
          </FormSection>
          <FormSection title={'Swiftarr'}>
            <PickerField<SwiftarrClientApp | undefined>
              name={'swiftarrClient'}
              testID={'clientAppSwiftarrClient-button'}
              label={'Swiftarr Client'}
              value={values.swiftarrClient}
              choices={SWIFTARR_CLIENT_CHOICES}
              getTitle={getClientTitle}
              addUndefinedOption={true}
              helperText={'Marks this as one of the known Swiftarr clients. Not shown to users.'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              testID={'clientAppSave-button'}
              buttonText={buttonText}
              onPress={handleSubmit}
              disabled={!isValid || !dirty || isSubmitting}
              isLoading={isSubmitting}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
