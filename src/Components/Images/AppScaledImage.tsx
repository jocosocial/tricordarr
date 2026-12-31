import FastImage, {
  type Source as FastImageSource,
  type ImageStyle as FastImageStyle,
  type OnErrorEvent,
  type OnLoadEvent,
  type OnProgressEvent,
} from '@d11/react-native-fast-image';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {type StyleProp, StyleSheet, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

const IMAGE_PLACEHOLDER_HEIGHT = 200;

interface ImageDimensionProps {
  width?: number;
  height?: number;
}

interface AppScaledImageProps {
  image: FastImageSource;
  style?: StyleProp<FastImageStyle>;
  onLoad?: (event: OnLoadEvent) => void;
  /** Holds an animated image still. */
  paused?: boolean;
  onError?: (event: OnErrorEvent) => void;
  onProgress?: (event: OnProgressEvent) => void;
  /** Caps the rendered width and centers the image. Unset on phones, where images fill the width. */
  maxWidth?: number;
  /** Caps the rendered height by capping the width to maxHeight * aspect ratio. */
  maxHeight?: number;
}

/**
 * @internal Do not use directly. Use {@link AppImage} or {@link APIImage} instead.
 *
 * Displays a remote image using FastImage at 100% width with proportional height, optionally
 * capped by maxWidth / maxHeight (centered) for wide layouts.
 * Uses FastImage.getSize to retrieve dimensions from the FastImage cache rather than
 * Image.getSize (which would use a different HTTP client and cause duplicate requests).
 *
 * getSize is cache-only: on cache hit, dimensions arrive immediately without any network
 * request. On cache miss, we render a hidden FastImage to trigger the actual download and
 * obtain dimensions from its onLoad event (avoiding a duplicate fetch).
 *
 * Not suitable for bundled assets — FastImage's cache-based getSize does not work with
 * local asset URIs on Android Release builds. Asset images with known dimensions are
 * handled directly by AppImage using FastImage with pre-resolved dimensions.
 *
 * While dimensions are loading, renders a placeholder View with a reserved minimum height
 * to bound layout shift. This prevents scroll jumps when images load in a list.
 */
export const AppScaledImage = ({
  image,
  style,
  onLoad,
  onError,
  onProgress,
  maxWidth,
  maxHeight,
  paused,
}: AppScaledImageProps) => {
  const [imageSize, setImageSize] = useState<ImageDimensionProps>({width: undefined, height: undefined});
  const [cacheMiss, setCacheMiss] = useState(false);
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  useEffect(() => {
    if (image.uri) {
      setCacheMiss(false);
      FastImage.getSize(
        image.uri,
        (width, height) => {
          setImageSize({width, height});
        },
        () => {
          setCacheMiss(true);
        },
      );
    }
  }, [image.uri]);

  const handleFallbackLoad = useCallback(
    (event: OnLoadEvent) => {
      setImageSize({width: event.nativeEvent.width, height: event.nativeEvent.height});
      onLoad?.(event);
    },
    [onLoad],
  );

  // 0 / 0 by default is NaN which produces very funky not helpful errors.
  const hasSize = !!imageSize.width && !!imageSize.height && !!image.uri;
  // https://stackoverflow.com/questions/36436913/image-contain-resizemode-not-working-in-react-native
  const aspectRatio = hasSize ? (imageSize.width ?? 1) / (imageSize.height ?? 1) : 1;
  const widthCap = Math.min(maxWidth ?? Infinity, maxHeight !== undefined ? maxHeight * aspectRatio : Infinity);

  // Built before the early return below so the hook is not conditional.
  const styles = useMemo(
    () =>
      StyleSheet.create({
        placeholder: {
          height: IMAGE_PLACEHOLDER_HEIGHT,
          width: '100%',
          backgroundColor: theme.colors.surfaceVariant,
          borderRadius: 8,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.marginVerticalSmall,
        },
        image: {
          flex: 1,
          height: undefined,
          width: undefined,
          aspectRatio,
        },
        // The cap goes around the image, never on it. An image that caps its own width keeps the height of the full
        // width, which crops its sides. The explicit 100% width gives alignSelf center something to center.
        cap: {
          width: '100%',
          maxWidth: widthCap,
          alignSelf: 'center',
        },
      }),
    [aspectRatio, commonStyles, theme.colors.surfaceVariant, widthCap],
  );

  if (!hasSize) {
    return (
      <View style={styles.placeholder}>
        <ActivityIndicator />
        {cacheMiss && image.uri && (
          <FastImage
            style={placeholderHiddenImageStyle.hidden}
            source={{uri: image.uri}}
            paused={true}
            onLoad={handleFallbackLoad}
            onError={onError}
          />
        )}
      </View>
    );
  }

  const scaledImage = (
    <FastImage
      style={[styles.image, style]}
      source={{uri: image.uri}}
      paused={paused}
      onLoad={onLoad}
      onError={onError}
      onProgress={onProgress}
    />
  );

  return Number.isFinite(widthCap) ? <View style={styles.cap}>{scaledImage}</View> : scaledImage;
};

const placeholderHiddenImageStyle = StyleSheet.create({
  hidden: {
    width: 0,
    height: 0,
    position: 'absolute',
  },
});
