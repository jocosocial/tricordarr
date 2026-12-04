import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {FormView} from '#src/Components/Forms/FormView';
import {PhotostreamImageSelectionView} from '#src/Components/Views/Photostream/PhotostreamImageSelectionView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {formatSecondsToHumanReadable} from '#src/Libraries/DateTime';
import type {EventData} from '#src/Structs/ControllerStructs';
import type {PhotostreamCreateFormValues} from '#src/Types/FormValues';

interface PhotostreamImageCreateFormProps {
  onSubmit: (values: PhotostreamCreateFormValues, helpers: FormikHelpers<PhotostreamCreateFormValues>) => void;
  initialValues?: PhotostreamCreateFormValues;
  locations: string[];
  events: EventData[];
  savePhoto?: boolean;
}

const validationSchema = Yup.object()
  .shape({
    locationName: Yup.string(),
    eventData: Yup.object(),
  })
  .test('at-least-one', 'At least one of the fields must be provided', value => {
    const {locationName, eventData} = value;
    return locationName !== undefined || eventData !== undefined;
  });

export const PhotostreamImageCreateForm = ({
  onSubmit,
  locations,
  events,
  savePhoto,
  initialValues = {locationName: undefined, eventData: undefined, savePhoto: savePhoto},
}: PhotostreamImageCreateFormProps) => {
  const {photostreamUploadRateLimit} = useClientSettings();
  const rateLimitCopy =
    photostreamUploadRateLimit > 0
      ? `You can only post one image every ${formatSecondsToHumanReadable(photostreamUploadRateLimit)}.`
      : 'There is currently no wait between photostream posts.';

  const getLocationTitle = (value: string | undefined) => {
    if (value) {
      return value.toString();
    }
    return 'None';
  };

  const getEventTitle = (e: EventData | undefined) => {
    return e ? e.title : 'None';
  };

  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <FormView>
          <Text variant={'labelMedium'}>
            {rateLimitCopy} Posts cannot be removed except by moderators. Any text will be automatically blurred. Choose
            wisely!
          </Text>
          <PhotostreamImageSelectionView />
          <Text variant={'labelMedium'}>At least one of Location or Event must be selected.</Text>
          <PickerField<string>
            name={'locationName'}
            testID={'photostreamLocation-button'}
            label={'Location'}
            choices={locations}
            value={values.locationName}
            getTitle={getLocationTitle}
            addUndefinedOption={true}
          />
          <PickerField<EventData>
            name={'eventData'}
            testID={'photostreamEvent-button'}
            label={'Event'}
            choices={events}
            value={values.eventData}
            getTitle={getEventTitle}
            addUndefinedOption={true}
          />
          <BooleanField
            name={'savePhoto'}
            testID={'photostreamSavePhoto-switch'}
            label={'Save Photo to Device'}
            value={values.savePhoto}
          />
          <PrimaryActionButton
            disabled={!(values.eventData || values.locationName) || isSubmitting || !isValid}
            isLoading={isSubmitting}
            onPress={handleSubmit}
            buttonText={'Post'}
            testID={'photostreamPost-button'}
          />
        </FormView>
      )}
    </Formik>
  );
};
