import FastImage, {
  type Source as FastImageSource,
  type ImageStyle as FastImageStyle,
  type OnErrorEvent,
  type OnLoadEvent,
} from '@d11/react-native-fast-image';
import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  type ImageStyle as RNImageStyle,
  type StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {Card} from 'react-native-paper';
import {useAnimatedRef} from 'react-native-reanimated';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AnimationControls} from '#src/Components/Images/AnimationControls';
import {AppFramedImage} from '#src/Components/Images/AppFramedImage';
import {AppScaledImage} from '#src/Components/Images/AppScaledImage';
import {useLightboxControls} from '#src/Components/Lightbox/state';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useAnimationPlayback} from '#src/Hooks/Image/useAnimationPlayback';
import {alertImagesDisabled} from '#src/Libraries/Alerts/ImageAlerts';
import type {ImageSize} from '#src/Libraries/ImageLayout';
import {createLogger} from '#src/Libraries/Logger';
import type {APIImageSizePaths, AppImageMetaData} from '#src/Types/AppImageMetaData';

const logger = createLogger('APIImage.tsx');

const staticStyles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  imageContainer: {
    position: 'relative',
  },
  imageDebugIcon: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 4,
    zIndex: 1,
  },
});

interface APIImageV2Props {
  path: string;
  style?: StyleProp<FastImageStyle | RNImageStyle>;
  /**
   * 'framedimage' fills its parent, which must have a size, in every state including loading,
   * errored and disabled. The others size themselves.
   */
  mode?: 'cardcover' | 'image' | 'avatar' | 'scaledimage' | 'framedimage';
  /** Called with the image's own size once it has loaded. Only for 'framedimage' mode. */
  onImageSize?: (size: ImageSize) => void;
  /** 'cover' fills the frame, cropping what overhangs, instead of showing the whole image. Only for 'framedimage' mode. */
  fit?: 'contain' | 'cover';
  /** Square off the frame's corners. Only for 'framedimage' mode. */
  squareCorners?: boolean;
  disableTouch?: boolean;
  staticSize?: keyof typeof APIImageSizePaths;
  onPress?: () => void;
  /**
   * Size for avatar mode. Defaults to styleDefaults.avatarSize.
   */
  size?: number;
  /** scaledimage mode only: caps the width and centers the image. See AppScaledImage. */
  maxWidth?: number;
  /**
   * Load from this server instead of the active session's. Image URLs carry no credentials, so
   * this is how another account's avatar (on its own server) can be shown.
   */
  serverUrl?: string;
  /** Called when the image can't be loaded, instead of showing the error to the user. */
  onLoadError?: () => void;
}

/**
 * Displays an Image from the Swiftarr API. This will properly handle itself if the Images
 * feature is disabled. It will also include an image viewer that allows the user to see
 * the image in more detail.
 *
 * Setting your own onPress disables the embedded image viewer.
 */
export const APIImage = ({
  path,
  style,
  mode = 'scaledimage',
  onImageSize,
  fit,
  squareCorners = false,
  disableTouch,
  staticSize,
  onPress,
  size,
  maxWidth,
  serverUrl: serverUrlOverride,
  onLoadError,
}: APIImageV2Props) => {
  const [viewerImages, setViewerImages] = useState<AppImageMetaData[]>([]);
  const hasRequestedFullPreload = React.useRef(false);
  const fullPreloadTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const {commonStyles, styleDefaults} = useStyles();
  const avatarSize = size ?? styleDefaults.avatarSize;
  const {getIsDisabled} = useFeature();
  const isDisabled = getIsDisabled(SwiftarrFeature.images);
  const {appConfig} = useConfig();
  const {serverUrl: sessionServerUrl} = useSwiftarrQueryClient();
  const serverUrl = serverUrlOverride ?? sessionServerUrl;
  const {fromIdenticon, fromFileName, toLightboxImage} = useAppImage();
  const [imageSourceMetadata, setImageSourceMetadata] = useState<AppImageMetaData>(
    staticSize === 'identicon' ? fromIdenticon(path, serverUrl) : fromFileName(path, serverUrl),
  );
  const {setSnackbarPayload} = useSnackbar();
  const [imageSource, setImageSource] = useState<FastImageSource | undefined>(undefined);
  // True from the moment a source URI is handed to FastImage until it loads or errors.
  // The `!imageSource` spinner below only covers resolving the URI (a local, near-instant
  // step); without this the image area is blank for the whole download.
  const [isImageLoading, setIsImageLoading] = useState(true);
  const {theme} = useAppTheme();
  const {openLightbox} = useLightboxControls();
  const thumbRef = useAnimatedRef<View>();
  const playback = useAnimationPlayback(path);
  const {onLoad: onPlaybackLoad} = playback;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        disabledCard: {
          ...commonStyles.marginVerticalSmall,
        },
        image: {
          ...commonStyles.headerImage,
          ...StyleSheet.flatten(style),
        },
        loadingCard: {
          ...commonStyles.marginVerticalSmall,
        },
        imageLoadingOverlay: {
          ...staticStyles.fill,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
        cardCover: {
          ...commonStyles.cardCover,
          ...commonStyles.roundedBorderCard,
          overflow: 'hidden',
        },
        framedDisabled: {
          ...StyleSheet.absoluteFill,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          ...(squareCorners ? undefined : commonStyles.roundedBorderCard),
          backgroundColor: theme.colors.surfaceVariant,
        },
        // Keeps the controls over an image that is capped and centered.
        controlsCap: {
          ...(maxWidth === undefined ? undefined : {width: '100%', maxWidth, alignSelf: 'center'}),
        },
        avatar: {
          width: avatarSize,
          height: avatarSize,
          borderRadius: avatarSize / 2,
        },
      }),
    [avatarSize, commonStyles, maxWidth, squareCorners, style, theme.colors.surfaceVariant],
  );

  /**
   * Render cached hits from the local file path so FastImage does not revalidate the original
   * remote URL and trigger another GET for images we already have on disk.
   */
  const getCachedFileSource = useCallback((cachePath: string): FastImageSource => {
    return {uri: `file://${cachePath}`};
  }, []);

  /**
   * Callback that fires when the image is pressed. Opens the global lightbox.
   */
  const onPressDefault = useCallback(() => {
    if (viewerImages.length === 0) {
      setSnackbarPayload({message: 'Error loading image', messageType: 'error'});
      return;
    }
    openLightbox({
      images: viewerImages.map(metadata =>
        toLightboxImage(metadata, {
          thumbRef,
          type: mode === 'avatar' ? 'circle-avi' : 'image',
          thumbBorderRadius: mode === 'avatar' ? avatarSize / 2 : undefined,
        }),
      ),
      index: 0,
    });
  }, [openLightbox, setSnackbarPayload, viewerImages, thumbRef, mode, avatarSize, toLightboxImage]);

  /**
   * Callback that fires when the image fails to load. This will display an error message
   * in the snackbar.
   */
  const onError = useCallback(
    (event: OnErrorEvent) => {
      setIsImageLoading(false);
      const message = String(event.nativeEvent.error);
      // Native image load cancellation (e.g. scroll/cell reuse) should not surface as user error.
      const isCancellation = /cancell(ed|ation)/i.test(message) || /operation cancelled/i.test(message);
      if (isCancellation) {
        return;
      }
      if (onLoadError) {
        onLoadError();
      } else {
        setSnackbarPayload({message, messageType: 'error'});
      }
    },
    [onLoadError, setSnackbarPayload],
  );

  /**
   * Preloads the full size image.
   */
  const requestFullPreload = useCallback(() => {
    if (!imageSourceMetadata.fullURI) {
      return;
    }
    FastImage.preload([{uri: imageSourceMetadata.fullURI, priority: FastImage.priority.low}]);
  }, [imageSourceMetadata.fullURI]);

  /**
   * Callback that fires when the image is successfully loaded. This will give information
   * to the image viewer.
   */
  const onLoad = useCallback(
    (event: OnLoadEvent) => {
      setIsImageLoading(false);
      setViewerImages([imageSourceMetadata]);
      onPlaybackLoad(event);
    },
    [imageSourceMetadata, onPlaybackLoad],
  );

  /**
   * Effect to set the image source metadata on mount. This is used to display the image in
   * the image viewer and what to show in the underlying image component.
   */
  React.useEffect(() => {
    const nextMetadata = staticSize === 'identicon' ? fromIdenticon(path, serverUrl) : fromFileName(path, serverUrl);
    setImageSourceMetadata(nextMetadata);
  }, [path, serverUrl, staticSize, fromIdenticon, fromFileName]);

  /**
   * A new URI means a new download, so show the spinner again until it lands.
   */
  React.useEffect(() => {
    setIsImageLoading(true);
  }, [imageSource?.uri]);

  React.useEffect(() => {
    hasRequestedFullPreload.current = false;
    if (fullPreloadTimer.current) {
      clearTimeout(fullPreloadTimer.current);
      fullPreloadTimer.current = null;
    }
  }, [imageSourceMetadata.fullURI, imageSourceMetadata.thumbURI]);

  /**
   * Background-fetch the full image whenever a thumbnail is on screen.
   * staticSize="thumb" still displays the thumb, but callers like PerformerHeaderCard
   * need the full size cached before the detail screen opens. Avatars skip this so
   * forum/chat lists do not pull full-size user photos.
   */
  React.useEffect(() => {
    const shouldScheduleFullPreload =
      mode !== 'avatar' &&
      !!imageSourceMetadata.thumbURI &&
      imageSource?.uri === imageSourceMetadata.thumbURI &&
      !hasRequestedFullPreload.current;

    if (!shouldScheduleFullPreload) {
      return;
    }

    fullPreloadTimer.current = setTimeout(() => {
      hasRequestedFullPreload.current = true;
      fullPreloadTimer.current = null;
      requestFullPreload();
    }, appConfig.imagePreloadDelaySeconds * 1000);

    return () => {
      if (fullPreloadTimer.current) {
        clearTimeout(fullPreloadTimer.current);
        fullPreloadTimer.current = null;
      }
    };
  }, [appConfig.imagePreloadDelaySeconds, imageSource?.uri, imageSourceMetadata.thumbURI, mode, requestFullPreload]);

  /**
   * Sets the image source to the appropriate URI based on the initial size.
   * staticSize="thumb" always displays the thumbnail even if the full image is
   * already cached; skipThumbnails only applies to unlocked (non-staticSize) images.
   */
  React.useEffect(() => {
    if (staticSize === 'thumb') {
      if (!imageSourceMetadata.thumbURI) {
        return;
      }
      const thumbSource = {uri: imageSourceMetadata.thumbURI};
      setImageSource(thumbSource);
      return;
    }
    if (staticSize === 'identicon') {
      if (!imageSourceMetadata.identiconURI) {
        return;
      }
      const identiconSource = {uri: imageSourceMetadata.identiconURI};
      setImageSource(identiconSource);
      return;
    }
    if (!imageSourceMetadata.fullURI) {
      return;
    }
    const checkCacheAndSetSource = async () => {
      let cachePath: string | null = null;
      try {
        cachePath = await FastImage.getCachePath({uri: imageSourceMetadata.fullURI!});
      } catch (error) {
        logger.warn('Failed to get image cache path', error);
      }
      const fallbackUri = appConfig.skipThumbnails ? imageSourceMetadata.fullURI : imageSourceMetadata.thumbURI;

      if (cachePath) {
        const fullSource = getCachedFileSource(cachePath);
        setImageSource(fullSource);
      } else {
        if (!fallbackUri) {
          return;
        }
        const fallbackSource = {uri: fallbackUri};
        setImageSource(fallbackSource);
      }
    };
    void checkCacheAndSetSource();
  }, [
    getCachedFileSource,
    mode,
    path,
    staticSize,
    appConfig.skipThumbnails,
    imageSourceMetadata.fullURI,
    imageSourceMetadata.thumbURI,
    imageSourceMetadata.identiconURI,
  ]);

  /**
   * If the Images feature of Swiftarr is disabled, then show a generic disabled icon.
   */
  if (isDisabled) {
    if (mode === 'framedimage') {
      return (
        <View style={styles.framedDisabled}>
          <AppIcon icon={AppIcons.imageDisabled} onPress={alertImagesDisabled} />
        </View>
      );
    }
    return (
      <Card.Content style={styles.disabledCard}>
        <AppIcon icon={AppIcons.imageDisabled} onPress={alertImagesDisabled} />
      </Card.Content>
    );
  }

  // AppFramedImage shows its own loading state, so the frame is the same before and after the
  // source resolves.
  if (!imageSource && mode !== 'framedimage') {
    return (
      <Card.Content style={styles.loadingCard}>
        <ActivityIndicator />
      </Card.Content>
    );
  }

  const isThumbnail = imageSource?.uri === imageSourceMetadata.thumbURI;
  const fillStyle = mode === 'framedimage' ? StyleSheet.absoluteFill : undefined;
  // scaledimage and framedimage have their own placeholder + spinner. Avatars are excluded on
  // purpose: they are small, usually cached, and appear dozens at a time in chat and forum lists,
  // where a spinner per row is noise, not feedback.
  const showLoadingOverlay = isImageLoading && (mode === 'image' || mode === 'cardcover');
  // Avatars are too small for a button, so with auto-play off they simply stay still.
  const showControls = playback.showControls && mode !== 'avatar';

  // A custom onPress skips opening the lightbox so callers can own the gallery
  // (ContentPostImages) or disable it. disableTouch is how AvatarImage opts out.
  return (
    <View style={fillStyle ?? styles.controlsCap}>
      <TouchableOpacity style={fillStyle} disabled={disableTouch} activeOpacity={1} onPress={onPress || onPressDefault}>
        <View ref={thumbRef} collapsable={false} style={fillStyle ?? staticStyles.imageContainer}>
          {mode === 'cardcover' && (
            <FastImage
              resizeMode={'cover'}
              style={[styles.cardCover, style as FastImageStyle]}
              source={imageSource}
              paused={playback.paused}
              onLoad={onLoad}
              onError={onError}
            />
          )}
          {mode === 'image' && (
            <FastImage
              resizeMode={'cover'}
              style={styles.image as FastImageStyle}
              source={imageSource}
              paused={playback.paused}
              onLoad={onLoad}
              onError={onError}
            />
          )}
          {mode === 'avatar' && (
            <FastImage
              resizeMode={'cover'}
              style={[styles.avatar, style as FastImageStyle]}
              source={imageSource}
              paused={playback.paused}
              onLoad={onLoad}
              onError={onError}
            />
          )}
          {mode === 'framedimage' && (
            <AppFramedImage
              image={imageSource}
              paused={playback.paused}
              fit={fit}
              squareCorners={squareCorners}
              onLoad={onLoad}
              onError={onError}
              onImageSize={onImageSize}
            />
          )}
          {mode === 'scaledimage' && imageSource && (
            <AppScaledImage
              image={imageSource}
              paused={playback.paused}
              style={style as FastImageStyle}
              maxWidth={maxWidth}
              onLoad={onLoad}
              onError={onError}
            />
          )}
          {showLoadingOverlay && (
            <View style={styles.imageLoadingOverlay} pointerEvents={'none'}>
              <ActivityIndicator />
            </View>
          )}
          {appConfig.enableDeveloperOptions && mode !== 'avatar' && (
            <View style={staticStyles.imageDebugIcon}>
              <AppIcon
                icon={isThumbnail ? AppIcons.thumbnail : staticSize === 'identicon' ? AppIcons.user : AppIcons.full}
                small={true}
                color={theme.colors.constantWhite}
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
      {showControls && (
        <AnimationControls isPlaying={playback.isPlaying} onToggle={playback.toggle} onStop={playback.stop} />
      )}
    </View>
  );
};
