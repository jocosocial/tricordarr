import FastImage, {
  type Source as FastImageSource,
  type OnErrorEvent,
  type OnLoadEvent,
  type OnProgressEvent,
} from '@d11/react-native-fast-image';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import type {ImageSize} from '#src/Libraries/ImageLayout';

interface AppFramedImageProps {
  /** Undefined while the source is still being resolved; the frame shows its loading state. */
  image?: FastImageSource;
  onLoad?: (event: OnLoadEvent) => void;
  /** Holds an animated image still. */
  paused?: boolean;
  onError?: (event: OnErrorEvent) => void;
  onProgress?: (event: OnProgressEvent) => void;
  /** 'contain' (the default) shows the whole image; 'cover' fills the frame and crops the overhang (once the image's size is known). */
  fit?: 'contain' | 'cover';
  /** Called with the image's own size once it has loaded. */
  onImageSize?: (size: ImageSize) => void;
  /** Square off the frame's corners, for a photo that runs to the edges of the screen. */
  squareCorners?: boolean;
}

/**
 * @internal Do not use directly. Use {@link APIImage} instead.
 *
 * Shows an image, whole by default, inside a frame sized entirely by the parent. Nothing the image
 * does (resolving, loading, failing) changes the frame's size by itself.
 */
export const AppFramedImage = ({
  image,
  fit = 'contain',
  onLoad,
  onError,
  onProgress,
  onImageSize,
  squareCorners = false,
  paused,
}: AppFramedImageProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  // Whether the image's own size has been reported yet. See handleLoad.
  const [sized, setSized] = useState(false);
  const uri = image?.uri;

  // A new URI is a new image: drop the previous one's state.
  useEffect(() => {
    setStatus('loading');
    setSized(false);
  }, [uri]);

  // A cropping load reports the size of the cropped result, which is the frame, not the image. So the
  // image is first loaded whole to learn its size (reported once), and only then cropped to fill.
  const handleLoad = useCallback(
    (event: OnLoadEvent) => {
      setStatus('loaded');
      if (!sized) {
        setSized(true);
        onImageSize?.({width: event.nativeEvent.width, height: event.nativeEvent.height});
      }
      onLoad?.(event);
    },
    [onImageSize, onLoad, sized],
  );

  const handleError = useCallback(
    (event: OnErrorEvent) => {
      setStatus('error');
      onError?.(event);
    },
    [onError],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        frame: {
          ...StyleSheet.absoluteFill,
          ...commonStyles.overflowHidden,
          ...(squareCorners ? undefined : commonStyles.roundedBorderCard),
          ...(status === 'loaded' ? undefined : {backgroundColor: theme.colors.surfaceVariant}),
        },
        image: {
          width: '100%',
          height: '100%',
        },
        overlay: {
          ...StyleSheet.absoluteFill,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
      }),
    [commonStyles, theme, status, squareCorners],
  );

  return (
    <View style={styles.frame}>
      {image && (
        <FastImage
          style={styles.image}
          source={image}
          paused={paused}
          resizeMode={fit === 'cover' && sized ? FastImage.resizeMode.cover : FastImage.resizeMode.contain}
          onLoad={handleLoad}
          onError={handleError}
          onProgress={onProgress}
        />
      )}
      {status !== 'loaded' && (
        <View style={styles.overlay} pointerEvents={'none'}>
          {status === 'error' ? <AppIcon icon={AppIcons.error} /> : <ActivityIndicator />}
        </View>
      )}
    </View>
  );
};
