import FastImage, {type ImageStyle as FastImageStyle} from '@d11/react-native-fast-image';
import React from 'react';
import {Image, type ImageStyle as RNImageStyle, type StyleProp, StyleSheet, TouchableOpacity, View} from 'react-native';
import {Card} from 'react-native-paper';
import {useAnimatedRef} from 'react-native-reanimated';

import {AnimationControls} from '#src/Components/Images/AnimationControls';
import {AppScaledImage} from '#src/Components/Images/AppScaledImage';
import {useLightboxControls} from '#src/Components/Lightbox/state';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAnimationPlayback} from '#src/Hooks/Image/useAnimationPlayback';
import type {AppImageMetaData} from '#src/Types/AppImageMetaData';

interface AppImageProps {
  style?: StyleProp<FastImageStyle | RNImageStyle>;
  mode?: 'cardcover' | 'image' | 'avatar' | 'scaledimage';
  image: AppImageMetaData;
  disableTouch?: boolean;
  viewerImages?: AppImageMetaData[];
  initialViewerIndex?: number;
  onPress?: () => void;
}

/**
 * AppImage is for displaying an image. Very similar to APIImage, but without the API integration.
 * Used for displaying app assets and locally taken image data.
 *
 * Tapping the image opens the global Lightbox unless `onPress` is provided, which
 * takes over the press handler and skips the viewer.
 *
 * "Locally taken image data" means image data that came from the camera via a proper dataURI.
 * Examples include PhotostreamImageSelectionView or ContentPostAttachedImage.
 *
 * @param image The APIImageV2Data that feeds this image.
 * @param style Custom style props for the image display component.
 * @param mode Underlying component to use for the image display.
 * @param disableTouch Disable touching the image.
 * @constructor
 */
export const AppImage = ({
  image,
  style,
  mode = 'cardcover',
  disableTouch = false,
  viewerImages = [],
  initialViewerIndex,
  onPress,
}: AppImageProps) => {
  const {commonStyles} = useStyles();
  // A caller that sets its own height takes the cover off the default aspect ratio. Left in, the
  // ratio derives the width from that height instead of filling the card.
  const flatCover = StyleSheet.flatten([commonStyles.cardCover, style]) as RNImageStyle;
  const cardCoverStyle = flatCover.height === undefined ? flatCover : {...flatCover, aspectRatio: undefined};
  const {openLightbox} = useLightboxControls();
  const thumbRef = useAnimatedRef<View>();
  const playback = useAnimationPlayback(image.dataURI);
  const {toLightboxImage, getSourceURI} = useAppImage();

  const handlePress = () => {
    const images = (viewerImages.length === 0 ? [image] : viewerImages).map((metadata, i) =>
      toLightboxImage(metadata, i === (initialViewerIndex ?? 0) ? {thumbRef} : {}),
    );
    openLightbox({
      images,
      index: initialViewerIndex ?? 0,
    });
  };

  // Prefer the require() source for bundled assets. On Android Release,
  // resolveAssetSource() returns a scheme-less drawable name that RN Image
  // accepts as a resource, but require() is the supported API.
  const imageSource = image.assetSource ?? {uri: getSourceURI(image)};
  const imageUriSource = {uri: getSourceURI(image)};

  return (
    <TouchableOpacity activeOpacity={1} onPress={onPress || handlePress} disabled={disableTouch}>
      <View ref={thumbRef} collapsable={false}>
        {mode === 'cardcover' && <Card.Cover style={cardCoverStyle} source={imageSource} />}
        {mode === 'image' &&
          // React Native's Image can't be paused. This is a small attachment preview, so it has no button.
          (image.dataURI && playback.paused ? (
            <FastImage
              resizeMode={'cover'}
              style={StyleSheet.flatten([commonStyles.headerImage, style]) as FastImageStyle}
              source={{uri: image.dataURI}}
              paused={true}
            />
          ) : (
            <Image
              resizeMode={'cover'}
              style={StyleSheet.flatten([commonStyles.headerImage, style]) as RNImageStyle}
              source={imageSource}
            />
          ))}
        {mode === 'scaledimage' &&
          (image.assetSource && image.assetWidth && image.assetHeight ? (
            <FastImage
              source={image.assetSource}
              style={[assetScaledImageStyles(image.assetWidth, image.assetHeight).image, style as FastImageStyle]}
              resizeMode={FastImage.resizeMode.contain}
            />
          ) : (
            <AppScaledImage
              image={imageUriSource}
              style={style as FastImageStyle}
              paused={playback.paused}
              onLoad={playback.onLoad}
            />
          ))}
      </View>
      {mode === 'scaledimage' && playback.showControls && (
        <AnimationControls isPlaying={playback.isPlaying} onToggle={playback.toggle} onStop={playback.stop} />
      )}
    </TouchableOpacity>
  );
};

const assetScaledImageStyles = (width: number, height: number) =>
  StyleSheet.create({
    image: {
      flex: 1,
      height: undefined,
      width: undefined,
      aspectRatio: width / height,
    },
  });
