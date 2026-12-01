import {StackScreenProps} from '@react-navigation/stack';
import {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {PhotostreamImageCreateForm} from '#src/Components/Forms/Photostream/PhotostreamImageCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useImage} from '#src/Context/Contexts/ImageContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {usePhotostreamCacheReducer} from '#src/Hooks/Photostream/usePhotostreamCacheReducer';
import {assertPhotostreamCaptureDateAllowed} from '#src/Libraries/ImageCaptureDate';
import {createLogger} from '#src/Libraries/Logger';
import {saveImageQueryToLocal} from '#src/Libraries/Storage/ImageStorage';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {usePhotostreamImageUploadMutation} from '#src/Queries/Photostream/PhotostreamMutations';
import {usePhotostreamLocationDataQuery} from '#src/Queries/Photostream/PhotostreamQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {PhotostreamUploadData} from '#src/Structs/ControllerStructs';
import {PhotostreamCreateFormValues} from '#src/Types/FormValues';

const logger = createLogger('PhotostreamImageCreateScreen.tsx');

export type Props = StackScreenProps<MainStackParamList, MainStackComponents.photostreamImageCreateScreen>;

export const PhotostreamImageCreateScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.photostreamHelpScreen}>
      <DisabledFeatureScreen feature={SwiftarrFeature.photostream}>
        <PhotostreamImageCreateScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const PhotostreamImageCreateScreenInner = ({navigation}: Props) => {
  const {data: locationData, refetch: refetchLocationData, isFetching} = usePhotostreamLocationDataQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetchLocationData, isRefreshing: isFetching});
  const uploadMutation = usePhotostreamImageUploadMutation();
  const {appConfig} = useConfig();
  const dispatchScrollToTop = useScrollToTopIntent();
  const {fromData} = useImage();
  const {prependImage} = usePhotostreamCacheReducer();
  const {setSnackbarPayload} = useSnackbar();

  const onSubmit = async (values: PhotostreamCreateFormValues, helpers: FormikHelpers<PhotostreamCreateFormValues>) => {
    if (!values.image) {
      helpers.setSubmitting(false);
      return;
    }
    // Re-check at submit time since the photo may have aged out while the form was open.
    const capturedAt = values.capturedAt ? new Date(values.capturedAt) : undefined;
    try {
      assertPhotostreamCaptureDateAllowed(capturedAt);
    } catch (err) {
      if (err instanceof Error) {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
      helpers.setSubmitting(false);
      return;
    }
    const payload: PhotostreamUploadData = {
      createdAt: capturedAt.toISOString(),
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
      const response = await uploadMutation.mutateAsync({
        imageUploadData: payload,
      });

      // The upload response is the created image, so the stream caches can be updated
      // locally instead of paying for a full refetch on the ship network.
      prependImage(response.data);

      // Signal photostream screens to scroll to top when user navigates back
      dispatchScrollToTop(
        MainStackComponents.photostreamScreen,
        CommonStackComponents.photostreamEventScreen,
        CommonStackComponents.photostreamUserScreen,
      );

      navigation.goBack();
    } catch (error) {
      // The error snackbar is raised by useTokenAuthMutation's onError. Swallow here so the
      // rejection doesn't escape into Formik's submit handling.
      logger.error('Photostream image upload failed.', error);
    }
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.photostreamHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [navigation]);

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
      <ScrollingContentView refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView>
          <PhotostreamImageCreateForm
            locations={locationData.locations}
            events={locationData.events}
            onSubmit={onSubmit}
            savePhoto={appConfig.userPreferences.autosavePhotos}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
