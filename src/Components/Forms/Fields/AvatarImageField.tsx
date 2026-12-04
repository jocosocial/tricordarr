import {useField} from 'formik';
import React from 'react';
import {Image as NativeImage, StyleSheet, View} from 'react-native';
import ImagePicker, {type Image} from 'react-native-image-crop-picker';
import {PERMISSIONS, request as requestPermission} from 'react-native-permissions';

import {ImageButtons} from '#src/Components/Buttons/ImageButtons';
import {APIImage} from '#src/Components/Images/APIImage';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {assertImageWithinSizeLimit, getImageCompressPickerOptions} from '#src/Libraries/ImageSize';
import {createLogger} from '#src/Libraries/Logger';
import {isIOS} from '#src/Libraries/Platform/Detection';
import type {ImageUploadData} from '#src/Structs/ControllerStructs';

const logger = createLogger('AvatarImageField.tsx');

interface AvatarImageFieldProps<TFormData> {
  name: keyof TFormData;
  testIDPrefix: string;
  imageData: ImageUploadData;
  /**
   * Overrides when the delete button is disabled. By default it is disabled unless `imageData`
   * had a filename, which suits an avatar that can only be cleared once it exists. Forms where a
   * freshly picked image should also be removable pass this.
   */
  disableDelete?: boolean;
}

/**
 * Shares lot with UserProfileAvatar but not in a Form context.
 */
export const AvatarImageField = <TFormData,>({
  imageData,
  name,
  testIDPrefix,
  disableDelete,
}: AvatarImageFieldProps<TFormData>) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {setSnackbarPayload} = useSnackbar();
  const [field, _2, helpers] = useField<ImageUploadData>(name as string);
  const {maxImageSize} = useClientSettings();
  const {appConfig} = useConfig();
  const autoCompress = appConfig.userPreferences.autoCompressOversizedImages;
  const compressOptions = getImageCompressPickerOptions(autoCompress, styleDefaults.imageSquareCropDimension);

  const styles = StyleSheet.create({
    image: {
      ...commonStyles.roundedBorderLarge,
      ...commonStyles.headerImage,
    },
    imageContainer: {
      ...commonStyles.flexRow,
      // ...commonStyles.alignItemsCenter,
      ...commonStyles.justifyCenter,
    },
  });

  const clearImage = async () => {
    await helpers.setValue({});
    // await setFieldValue(name, {});
  };

  const processImage = async (image: Image) => {
    assertImageWithinSizeLimit(image, maxImageSize);
    if (image.data) {
      await helpers.setValue({
        image: image.data,
      });
    }
  };

  const takeImage = async () => {
    const cameraPermission = isIOS ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const permissionStatus = await requestPermission(cameraPermission);
    logger.debug('Camera permission is', permissionStatus);
    try {
      const image = await ImagePicker.openCamera({
        cropping: true,
        width: styleDefaults.imageSquareCropDimension,
        height: styleDefaults.imageSquareCropDimension,
        includeBase64: true,
        mediaType: 'photo',
        ...compressOptions,
      });
      await processImage(image);
    } catch (err: any) {
      if (err instanceof Error && err.message !== 'User cancelled image selection') {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
    }
  };

  const pickImage = async () => {
    try {
      const image = await ImagePicker.openPicker({
        cropping: true,
        width: styleDefaults.imageSquareCropDimension,
        height: styleDefaults.imageSquareCropDimension,
        includeBase64: true,
        mediaType: 'photo',
        ...compressOptions,
      });
      await processImage(image);
    } catch (err: any) {
      if (err instanceof Error && err.message !== 'User cancelled image selection') {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
    }
  };

  return (
    <View>
      <View style={styles.imageContainer}>
        {field.value.filename && imageData.filename && (
          <APIImage path={imageData.filename} mode={'image'} style={styles.image} staticSize={'thumb'} />
        )}
        {field.value.image && (
          <NativeImage
            resizeMode={'cover'}
            style={styles.image}
            source={{uri: `data:image;base64,${field.value.image}`}}
          />
        )}
      </View>
      <ImageButtons
        testIDPrefix={testIDPrefix}
        clearImage={clearImage}
        pickImage={pickImage}
        takeImage={takeImage}
        style={commonStyles.justifyCenter}
        disableDelete={disableDelete ?? !imageData.filename}
      />
    </View>
  );
};
