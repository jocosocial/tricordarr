import React from 'react';

import {SliderRow} from '#src/Components/Forms/Fields/SliderRow';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

export const ImageSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [loadFullFirst, setLoadFullFirst] = React.useState(appConfig.skipThumbnails);
  const [imagePreloadDelaySeconds, setImagePreloadDelaySeconds] = React.useState(appConfig.imagePreloadDelaySeconds);
  const [autosavePhotos, setAutosavePhotos] = React.useState(appConfig.userPreferences.autosavePhotos);
  const [autoCompressOversizedImages, setAutoCompressOversizedImages] = React.useState(
    appConfig.userPreferences.autoCompressOversizedImages,
  );

  const handleLoadFullFirst = () => {
    const newvalue = !appConfig.skipThumbnails;
    updateAppConfig({
      skipThumbnails: newvalue,
    });
    setLoadFullFirst(newvalue);
  };

  const handleAutosavePhotos = () => {
    const newvalue = !appConfig.userPreferences.autosavePhotos;
    updateAppConfig({
      userPreferences: {
        autosavePhotos: newvalue,
      },
    });
    setAutosavePhotos(newvalue);
  };

  const handleAutoCompressOversizedImages = () => {
    const newvalue = !appConfig.userPreferences.autoCompressOversizedImages;
    updateAppConfig({
      userPreferences: {
        autoCompressOversizedImages: newvalue,
      },
    });
    setAutoCompressOversizedImages(newvalue);
  };

  /** Switches post images between the gallery and the stacked view. */
  const handleImageGalleryView = () => {
    const newvalue = !appConfig.userPreferences.imageGalleryView;
    updateAppConfig({
      userPreferences: {
        imageGalleryView: newvalue,
      },
    });
  };

  /** Turns auto-play of animated images on or off. */
  const handleAutoPlayAnimatedImages = () => {
    updateAppConfig({
      userPreferences: {
        autoPlayAnimatedImages: !appConfig.userPreferences.autoPlayAnimatedImages,
      },
    });
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <RowGroup>
          <SwitchRow
            testID={'imageGalleryView-switch'}
            label={'Gallery View'}
            onValueChange={handleImageGalleryView}
            helperText={
              'Show the images in a post in one row that scrolls sideways. When off, each image is shown on its own line.'
            }
            value={appConfig.userPreferences.imageGalleryView}
          />
          <SwitchRow
            testID={'autoPlayAnimatedImages-switch'}
            label={'Auto-Play Animated Images'}
            onValueChange={handleAutoPlayAnimatedImages}
            helperText={
              'Play GIFs and other animated images as soon as they are shown. When off, tap the play button to start one.'
            }
            value={appConfig.userPreferences.autoPlayAnimatedImages}
          />
          <SwitchRow
            testID={'skipThumbnails-switch'}
            label={'Load Full-Size Images First'}
            onValueChange={handleLoadFullFirst}
            helperText={'Skip loading image thumbnails first and instead load the full-size image.'}
            value={loadFullFirst}
          />
          <SliderRow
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
                imagePreloadDelaySeconds: value,
              });
            }}
          />
          <SwitchRow
            testID={'autosavePhotos-switch'}
            label={'Auto-Save Taken Photos'}
            onValueChange={handleAutosavePhotos}
            helperText={"Automatically save photos taken with the camera in this app to your device's photo library."}
            value={autosavePhotos}
          />
          <SwitchRow
            testID={'autoCompressOversizedImages-switch'}
            label={'Auto-Compress Oversized Images'}
            onValueChange={handleAutoCompressOversizedImages}
            helperText={
              'Automatically resize photos that exceed the server image size limit. When off, oversized photos are rejected instead.'
            }
            value={autoCompressOversizedImages}
          />
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
