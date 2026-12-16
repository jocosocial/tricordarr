import {useFormikContext} from 'formik';
import React, {type Dispatch, type SetStateAction, useCallback, useEffect} from 'react';
import {View} from 'react-native';
import ImagePicker, {type Image} from 'react-native-image-crop-picker';
import {PERMISSIONS, request as requestPermission} from 'react-native-permissions';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useContentImageAttachment} from '#src/Hooks/Image/useContentImageAttachment';
import {assertImageWithinSizeLimit, getImageCompressPickerOptions} from '#src/Libraries/ImageSize';
import {createLogger} from '#src/Libraries/Logger';
import {isIOS} from '#src/Libraries/Platform/Detection';
import type {PostContentData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ContentInsertMenuView.tsx');

interface ContentInsertMenuViewProps {
  visible: boolean;
  setVisible: Dispatch<SetStateAction<boolean>>;
  fieldName?: string;
  enablePhotos?: boolean;
  setEmojiVisible: Dispatch<SetStateAction<boolean>>;
  maxPhotos: number;
}

export const ContentInsertMenuView = ({
  visible,
  setVisible,
  setEmojiVisible,
  enablePhotos = true,
  fieldName = 'images',
  maxPhotos,
}: ContentInsertMenuViewProps) => {
  const {setSnackbarPayload} = useSnackbar();
  const {values, isSubmitting} = useFormikContext<PostContentData>();
  const {hasShutternaut} = useRoles();
  const {styleDefaults} = useStyles();
  const {maxImageSize} = useClientSettings();
  const {attachBase64Images, pasteFromClipboard} = useContentImageAttachment({maxPhotos, fieldName});
  const {appConfig} = useConfig();
  const autoCompress = appConfig.userPreferences.autoCompressOversizedImages;
  const compressOptions = getImageCompressPickerOptions(autoCompress, styleDefaults.imageSquareCropDimension);
  const currentPhotoCount = values.images.length;

  const getIcon = useCallback(() => {
    if (hasShutternaut) {
      return <AppIcon icon={AppIcons.shutternaut} />;
    }
    return undefined;
  }, [hasShutternaut]);

  const handleInsertEmoji = () => {
    setVisible(false);
    setEmojiVisible(true);
  };

  useEffect(() => {
    if (isSubmitting) {
      setVisible(false);
      setEmojiVisible(false);
    }
  }, [isSubmitting, setEmojiVisible, setVisible]);

  const takeImage = async () => {
    const cameraPermission = isIOS ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const permissionStatus = await requestPermission(cameraPermission);
    logger.debug('Camera permission is', permissionStatus);
    try {
      const image = await ImagePicker.openCamera({
        includeBase64: true,
        mediaType: 'photo',
        ...compressOptions,
      });
      processImage(image, true);
    } catch (err: any) {
      if (err instanceof Error && err.message !== 'User cancelled image selection') {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
    }
  };

  const pickImage = async () => {
    try {
      const image = await ImagePicker.openPicker({
        includeBase64: true,
        mediaType: 'photo',
        ...compressOptions,
      });
      processImage(image, false);
    } catch (err: any) {
      if (err instanceof Error && err.message !== 'User cancelled image selection') {
        setSnackbarPayload({message: err.message, messageType: 'error'});
      }
    }
  };

  const processImage = (image: Image, fromCamera: boolean = false) => {
    assertImageWithinSizeLimit(image, maxImageSize);
    if (image.data) {
      attachBase64Images([image.data], fromCamera);
      setVisible(false);
    }
  };

  /**
   * Attach the image on the clipboard, closing the menu once it lands.
   */
  const pasteImage = async () => {
    if (await pasteFromClipboard()) {
      setVisible(false);
    }
  };

  return (
    <>
      {visible && (
        <View>
          <ListSection>
            <BaseListItem title={'Custom Emoji'} onPress={handleInsertEmoji} />
            {enablePhotos && (
              <>
                <BaseListItem
                  disabled={currentPhotoCount >= maxPhotos}
                  title={`Take a New Photo (Max: ${maxPhotos})`}
                  right={getIcon}
                  onPress={takeImage}
                />
                <BaseListItem
                  disabled={currentPhotoCount >= maxPhotos}
                  title={`Attach Existing Photo (Max: ${maxPhotos})`}
                  right={getIcon}
                  onPress={pickImage}
                />
                <BaseListItem
                  disabled={currentPhotoCount >= maxPhotos}
                  title={`Paste Image (Max: ${maxPhotos})`}
                  right={getIcon}
                  onPress={pasteImage}
                />
              </>
            )}
          </ListSection>
        </View>
      )}
    </>
  );
};
