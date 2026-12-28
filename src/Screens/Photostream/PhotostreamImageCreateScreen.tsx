import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {PhotostreamImageCreateForm} from '#src/Components/Forms/Photostream/PhotostreamImageCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {RateLimitWarningView} from '#src/Components/Views/Warnings/RateLimitWarningView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useImage} from '#src/Context/Contexts/ImageContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {assertPhotostreamCaptureDateAllowed, getPhotostreamCreatedAt} from '#src/Libraries/ImageCaptureDate';
import {createLogger} from '#src/Libraries/Logger';
import {requestScrollToTop} from '#src/Libraries/ScrollToTop';
import {saveImageQueryToLocal} from '#src/Libraries/Storage/ImageStorage';
import {clockSkewStore} from '#src/Libraries/Time/ClockSkew';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePhotostreamImageUploadMutation} from '#src/Queries/Photostream/PhotostreamMutations';
import {usePhotostreamLocationDataQuery} from '#src/Queries/Photostream/PhotostreamQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {PhotostreamUploadData} from '#src/Structs/ControllerStructs';
import type {PhotostreamCreateFormValues} from '#src/Types/FormValues';

const logger = createLogger('PhotostreamImageCreateScreen.tsx');

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.photostreamImageCreateScreen>;

export const PhotostreamImageCreateScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.photostreamHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.photostream}>
        <PhotostreamImageCreateScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const PhotostreamImageCreateScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data: locationData, refetch: refetchLocationData, isFetching} = usePhotostreamLocationDataQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetchLocationData, isRefreshing: isFetching});
  const uploadMutation = usePhotostreamImageUploadMutation();
  const {appConfig} = useConfig();
  const {photostreamMaxCaptureAge} = useClientSettings();
  const {fromData} = useImage();
  const {setSnackbarPayload} = useSnackbar();

  const onSubmit = async (values: PhotostreamCreateFormValues, helpers: FormikHelpers<PhotostreamCreateFormValues>) => {
    if (!values.image) {
      helpers.setSubmitting(false);
      return;
    }
    // Re-check at submit time since the photo may have aged out while the form was open.
    const capturedAt = values.capturedAt ? new Date(values.capturedAt) : undefined;
    try {
      assertPhotostreamCaptureDateAllowed(capturedAt, photostreamMaxCaptureAge);
    } catch (err) {
      if (err instanceof Error) {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
      helpers.setSubmitting(false);
      return;
    }
    const payload: PhotostreamUploadData = {
      createdAt: getPhotostreamCreatedAt(capturedAt, clockSkewStore.getCorrectionMs()),
      ...(values.locationName ? {locationName: values.locationName} : undefined),
      ...(values.eventData ? {eventID: values.eventData.eventID} : undefined),
      image: values.image,
    };

    if (values.savePhoto) {
      await saveImageQueryToLocal(fromData(values.image));
    }

    // Awaited so Formik holds isSubmitting (and the submit button stays disabled) for the full
    // upload. Firing the mutation without awaiting re-enables the button mid-upload. See #533.
    try {
      await uploadMutation.mutateAsync({
        imageUploadData: payload,
      });

      // Signal photostream screens to scroll to top when user navigates back
      requestScrollToTop(
        CommonStackComponents.photostreamScreen,
        CommonStackComponents.photostreamEventScreen,
        CommonStackComponents.photostreamUserScreen,
      );

      navigation.goBack();
    } catch (error) {
      // useTokenAuthMutation's onError raises the error snackbar, except for a 429, which
      // RateLimitWarningView shows inline. Swallow here so the rejection doesn't escape into
      // Formik's submit handling.
      logger.error('Photostream image upload failed.', error);
    }
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.photostreamHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (!locationData) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <RateLimitWarningView error={uploadMutation.error} submittedAt={uploadMutation.submittedAt} />
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PhotostreamImageCreateForm
          locations={locationData.locations}
          events={locationData.events}
          onSubmit={onSubmit}
          savePhoto={appConfig.userPreferences.autosavePhotos}
        />
      </ScrollingContentView>
    </AppView>
  );
};
