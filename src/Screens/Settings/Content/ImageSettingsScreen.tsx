import {Formik} from 'formik';
import React from 'react';

import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {FormView} from '#src/Components/Forms/FormView';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

export const ImageSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {commonStyles} = useStyles();
  const [loadFullFirst, setLoadFullFirst] = React.useState(appConfig.skipThumbnails);
  const [imagePreloadDelaySeconds, setImagePreloadDelaySeconds] = React.useState(appConfig.imagePreloadDelaySeconds);
  const [autosavePhotos, setAutosavePhotos] = React.useState(appConfig.userPreferences.autosavePhotos);
  const [autoCompressOversizedImages, setAutoCompressOversizedImages] = React.useState(
    appConfig.userPreferences.autoCompressOversizedImages,
  );
  const [imageGalleryView, setImageGalleryView] = React.useState(appConfig.userPreferences.imageGalleryView);

  const handleLoadFullFirst = () => {
    const newvalue = !appConfig.skipThumbnails;
    updateAppConfig({
      ...appConfig,
      skipThumbnails: newvalue,
    });
    setLoadFullFirst(newvalue);
  };

  const handleAutosavePhotos = () => {
    const newvalue = !appConfig.userPreferences.autosavePhotos;
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        autosavePhotos: newvalue,
      },
    });
    setAutosavePhotos(newvalue);
  };

  const handleAutoCompressOversizedImages = () => {
    const newvalue = !appConfig.userPreferences.autoCompressOversizedImages;
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        autoCompressOversizedImages: newvalue,
      },
    });
    setAutoCompressOversizedImages(newvalue);
  };

  /** Switches post images between the gallery and the stacked view. */
  const handleImageGalleryView = () => {
    const newvalue = !appConfig.userPreferences.imageGalleryView;
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        imageGalleryView: newvalue,
      },
    });
    setImageGalleryView(newvalue);
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padSides={false}>
          <Formik initialValues={{}} onSubmit={() => {}}>
            <FormView>
              <BooleanField
                name={'imageGalleryView'}
                testID={'imageGalleryView-switch'}
                label={'Gallery View'}
                onPress={handleImageGalleryView}
                style={commonStyles.paddingHorizontalSmall}
                helperText={
                  'Show the images in a post in one row that scrolls sideways. When off, each image is shown on its own line.'
                }
                value={imageGalleryView}
              />
              <BooleanField
                name={'skipThumbnails'}
                testID={'skipThumbnails-switch'}
                label={'Load Full-Size Images First'}
                onPress={handleLoadFullFirst}
                style={commonStyles.paddingHorizontalSmall}
                helperText={'Skip loading image thumbnails first and instead load the full-size image.'}
                value={loadFullFirst}
              />
              <SliderField
                name={'imagePreloadDelaySeconds'}
                testID={'imagePreloadDelaySeconds-slider'}
                label={'Full-Size Image Preload Delay'}
                value={imagePreloadDelaySeconds}
                minimumValue={0}
                maximumValue={10}
                step={1}
                unit={'second'}
                helperText={
                  'Wait this long after showing a thumbnail before preloading the full-size image. Set to 0 to preload immediately.'
                }
                onValueChange={(value: number) => {
                  setImagePreloadDelaySeconds(value);
                }}
                onSlidingComplete={(value: number) => {
                  updateAppConfig({
                    ...appConfig,
                    imagePreloadDelaySeconds: value,
                  });
                }}
                style={commonStyles.paddingHorizontalSmall}
              />
              <BooleanField
                name={'autosavePhotos'}
                testID={'autosavePhotos-switch'}
                label={'Auto-Save Taken Photos'}
                onPress={handleAutosavePhotos}
                style={commonStyles.paddingHorizontalSmall}
                helperText={
                  "Automatically save photos taken with the camera in this app to your device's photo library."
                }
                value={autosavePhotos}
              />
              <BooleanField
                name={'autoCompressOversizedImages'}
                testID={'autoCompressOversizedImages-switch'}
                label={'Auto-Compress Oversized Images'}
                onPress={handleAutoCompressOversizedImages}
                style={commonStyles.paddingHorizontalSmall}
                helperText={
                  'Automatically resize photos that exceed the server image size limit. When off, oversized photos are rejected instead.'
                }
                value={autoCompressOversizedImages}
              />
            </FormView>
          </Formik>
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
