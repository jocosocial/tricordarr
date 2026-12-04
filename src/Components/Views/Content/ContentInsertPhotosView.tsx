import {useFormikContext} from 'formik';
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';

import {ContentPostAttachedImage} from '#src/Components/Images/ContentPostAttachedImage';
import {useLightboxControls} from '#src/Components/Lightbox/state';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {PostContentData} from '#src/Structs/ControllerStructs';
import type {AppImageMetaData} from '#src/Types/AppImageMetaData';

export const ContentInsertPhotosView = () => {
  const {commonStyles} = useStyles();
  const {values, setFieldValue, isSubmitting} = useFormikContext<PostContentData>();
  const [viewerImages, setViewerImages] = useState<AppImageMetaData[]>([]);
  const {openLightbox} = useLightboxControls();
  const {fromData, toLightboxImage} = useAppImage();

  const styles = StyleSheet.create({
    imageRow: {
      ...commonStyles.flexRow,
      ...commonStyles.flexWrap,
      ...commonStyles.gapSmall,
      ...commonStyles.marginTopSmall,
    },
  });

  useEffect(() => {
    setViewerImages(
      values.images
        .filter(img => img.image)
        .map(img => {
          return fromData(img.image!);
        }),
    );
  }, [values.images, fromData]);

  /**
   * Opens the composer-attachment gallery. Saving is disabled because these
   * images have not been uploaded yet.
   */
  const handleImagePress = useCallback(
    (index: number) => {
      openLightbox({
        images: viewerImages.map(metadata => toLightboxImage(metadata)),
        index,
        allowSave: false,
      });
    },
    [openLightbox, viewerImages, toLightboxImage],
  );

  if (values.images.length === 0) {
    return null;
  }

  return (
    <View style={styles.imageRow}>
      {values.images.map((imageData, index) => {
        return (
          <ContentPostAttachedImage
            key={index}
            onIconPress={() => {
              void setFieldValue(
                'images',
                values.images.filter((img, idx) => idx !== index),
              );
            }}
            onImagePress={() => handleImagePress(index)}
            disabled={isSubmitting}
            imageData={imageData}
          />
        );
      })}
    </View>
  );
};
