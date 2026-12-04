import React from 'react';
import {StyleSheet} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {AppImage} from '#src/Components/Images/AppImage';
import {ContentPostAttachment} from '#src/Components/Views/Content/ContentPostAttachment';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {AppIcons} from '#src/Enums/Icons';
import type {ImageUploadData} from '#src/Structs/ControllerStructs';

interface ContentPostAttachedImageProps {
  imageData: ImageUploadData;
  onIconPress: () => void;
  onImagePress: () => void;
  disabled?: boolean;
}

// Y'know, sometimes I wonder why I am the way I am. Why haven't I been doing the shorthand "props"
// this entire time? No idea.
export const ContentPostAttachedImage = (props: ContentPostAttachedImageProps) => {
  const {fromData} = useAppImage();
  const styles = StyleSheet.create({
    image: {width: 64, height: 64},
  });
  if (props.imageData.image) {
    return (
      <ContentPostAttachment
        onIconPress={props.onIconPress}
        onImagePress={props.onImagePress}
        disabled={props.disabled}>
        <AppImage
          onPress={props.onImagePress}
          mode={'image'}
          image={fromData(props.imageData.image)}
          style={styles.image}
        />
      </ContentPostAttachment>
    );
  } else if (props.imageData.filename) {
    return (
      <ContentPostAttachment onIconPress={props.onIconPress} disabled={props.disabled}>
        <APIImage
          onPress={props.onImagePress}
          path={props.imageData.filename}
          style={styles.image}
          mode={'image'}
          staticSize={'thumb'}
        />
      </ContentPostAttachment>
    );
  }
  return <AppIcon size={64} icon={AppIcons.error} />;
};
