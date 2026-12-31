/**
 * Copyright (c) JOB TODAY S.A. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
// Original code copied and simplified from the link below as the codebase is currently not maintained:
// https://github.com/jobtoday/react-native-image-viewing
import FastImage from '@d11/react-native-fast-image';
import {NavigationBar} from '@zoontek/react-native-navigation-bar';
import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {PixelRatio, StatusBar, StyleSheet, useWindowDimensions, View} from 'react-native';
import {Gesture} from 'react-native-gesture-handler';
import PagerView, {
  type PagerViewOnPageSelectedEvent,
  type PageScrollStateChangedNativeEvent,
} from 'react-native-pager-view';
import {Portal} from 'react-native-paper';
import Animated, {
  type AnimatableValue,
  type AnimatedRef,
  cancelAnimation,
  interpolate,
  measure,
  type MeasuredDimensions,
  ReduceMotion,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
  type WithSpringConfig,
} from 'react-native-reanimated';
import {scheduleOnRN, scheduleOnUI} from 'react-native-worklets';

import {Footer} from '#src/Components/Lightbox/chrome/Footer';
import {Header} from '#src/Components/Lightbox/chrome/Header';
import ImageItem from '#src/Components/Lightbox/pager/ImageItem/ImageItem';
import type {Lightbox} from '#src/Components/Lightbox/state';
import type {
  Dimensions,
  ImageSource,
  LightboxImage,
  LightboxTransforms,
  Transform,
} from '#src/Components/Lightbox/types';
import {ImageViewerSnackbar} from '#src/Components/Snackbars/ImageViewerSnackbar';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {isIOS} from '#src/Libraries/Platform/Detection';
import type {StringOrError} from '#src/Types';

type Rect = {x: number; y: number; width: number; height: number};

const PIXEL_RATIO = PixelRatio.get();

const SLOW_SPRING: WithSpringConfig = {
  mass: isIOS ? 1.25 : 0.75,
  damping: 300,
  stiffness: 800,
};
const FAST_SPRING: WithSpringConfig = {
  mass: isIOS ? 1.25 : 0.75,
  damping: 150,
  stiffness: 900,
};

function canAnimate(lightbox: Lightbox, reduceMotion: boolean): boolean {
  if (reduceMotion) {
    return false;
  }
  const img = lightbox.images[lightbox.index];
  return !!img.thumbRect && !!(img.dimensions || img.thumbDimensions);
}

export default function ImageViewRoot({
  lightbox: nextLightbox,
  onRequestClose,
  onPressSave,
  onPressShare,
  viewerMessage,
  setViewerMessage,
}: {
  lightbox: Lightbox | null;
  onRequestClose: () => void;
  onPressSave: (image: LightboxImage) => void;
  onPressShare: (image: LightboxImage) => void;
  viewerMessage: StringOrError;
  setViewerMessage: (message: StringOrError) => void;
}) {
  'use no memo';
  const ref = useAnimatedRef<View>();
  const reduceMotion = useReducedMotion();
  const [activeLightbox, setActiveLightbox] = useState(nextLightbox);
  // Lives here rather than in ImageView so it survives the remount
  // when the orientation-based key below changes on rotation.
  const [imageIndex, setImageIndex] = useState(nextLightbox?.index ?? 0);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const openProgress = useSharedValue(0);
  const thumbRects = useSharedValue<Record<number, MeasuredDimensions | null>>({});

  if (!activeLightbox && nextLightbox) {
    setActiveLightbox(nextLightbox);
    setImageIndex(nextLightbox.index);
  }
  // Dismissed but still mounted for the close animation, until onFullyClosed unmounts it.
  const isClosing = !!activeLightbox && !nextLightbox;

  useEffect(() => {
    if (!nextLightbox) {
      return;
    }

    const initial: Record<number, MeasuredDimensions | null> = {};
    nextLightbox.images.forEach((img, i) => {
      initial[i] = img.thumbRect ?? null;
    });
    thumbRects.set(initial);

    const isAnimated = canAnimate(nextLightbox, reduceMotion);

    // https://github.com/software-mansion/react-native-reanimated/issues/6677
    rAF_FIXED(() => {
      openProgress.set(isAnimated ? withClampedSpring(1, SLOW_SPRING) : 1);
    });
    return () => {
      // https://github.com/software-mansion/react-native-reanimated/issues/6677
      rAF_FIXED(() => {
        openProgress.set(isAnimated ? withClampedSpring(0, SLOW_SPRING) : 0);
      });
    };
  }, [nextLightbox, openProgress, thumbRects, reduceMotion]);

  const onFullyClosed = useCallback(() => {
    setActiveLightbox(null);
    scheduleOnUI(() => {
      'worklet';
      thumbRects.set({});
    });
    requestAnimationFrame(() => {
      void FastImage.clearMemoryCache();
    });
  }, [thumbRects]);

  useAnimatedReaction(
    () => openProgress.get() === 0,
    (isGone, wasGone) => {
      if (isGone && !wasGone) {
        scheduleOnRN(onFullyClosed);
      }
    },
  );

  const onFlyAway = useCallback(() => {
    'worklet';
    openProgress.set(0);
    scheduleOnRN(onRequestClose);
  }, [onRequestClose, openProgress]);

  // The lightbox renders above the app's Portal.Host, so Paper menus opened from its header would
  // portal beneath it. The nested Portal.Host below keeps them inside the overlay.
  return (
    // Keep it always mounted to avoid flicker on the first frame.
    <View
      style={[styles.screen, !activeLightbox && styles.screenHidden]}
      aria-modal
      accessibilityViewIsModal
      aria-hidden={!activeLightbox}>
      <Portal.Host>
        <Animated.View
          ref={ref}
          style={styles.container}
          collapsable={false}
          onLayout={e => {
            const layout = e.nativeEvent.layout;
            setOrientation(layout.height > layout.width ? 'portrait' : 'landscape');
          }}>
          {activeLightbox && (
            <ImageView
              key={activeLightbox.id + '-' + orientation}
              lightbox={activeLightbox}
              imageIndex={imageIndex}
              setImageIndex={setImageIndex}
              orientation={orientation}
              onRequestClose={onRequestClose}
              onPressSave={onPressSave}
              onPressShare={onPressShare}
              viewerMessage={viewerMessage}
              setViewerMessage={setViewerMessage}
              onFlyAway={onFlyAway}
              safeAreaRef={ref}
              openProgress={openProgress}
              thumbRects={thumbRects}
              isClosing={isClosing}
            />
          )}
        </Animated.View>
      </Portal.Host>
    </View>
  );
}

function ImageView({
  lightbox,
  imageIndex,
  setImageIndex,
  orientation,
  onRequestClose,
  onPressSave,
  onPressShare,
  viewerMessage,
  setViewerMessage,
  onFlyAway,
  safeAreaRef,
  openProgress,
  thumbRects,
  isClosing,
}: {
  lightbox: Lightbox;
  imageIndex: number;
  setImageIndex: React.Dispatch<React.SetStateAction<number>>;
  orientation: 'portrait' | 'landscape';
  onRequestClose: () => void;
  onPressSave: (image: LightboxImage) => void;
  onPressShare: (image: LightboxImage) => void;
  viewerMessage: StringOrError;
  setViewerMessage: (message: StringOrError) => void;
  onFlyAway: () => void;
  safeAreaRef: AnimatedRef<View>;
  openProgress: SharedValue<number>;
  thumbRects: SharedValue<Record<number, MeasuredDimensions | null>>;
  isClosing: boolean;
}) {
  const {images, allowSave = true, allowShare = true} = lightbox;
  // Capture at mount: after a rotation remount this is the preserved
  // current index, so the pager re-opens on the same image.
  const [initialImageIndex] = useState(imageIndex);
  const reduceMotion = useReducedMotion();
  const isAnimated = useMemo(() => canAnimate(lightbox, reduceMotion), [lightbox, reduceMotion]);
  const [isScaled, setIsScaled] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isInfoVisible, setIsInfoVisible] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const {appConfig} = useConfig();
  const autoPlay = appConfig.userPreferences.autoPlayAnimatedImages;
  // Which pages hold an animated image, learned as each one loads.
  const [animatedIndexes, setAnimatedIndexes] = useState<ReadonlySet<number>>(() => new Set());
  // The page the user pressed play on. Turning the page forgets it.
  const [playingIndex, setPlayingIndex] = useState<number>();
  const onAnimatedImage = useCallback((index: number) => {
    setAnimatedIndexes(previous => (previous.has(index) ? previous : new Set(previous).add(index)));
  }, []);
  // Taps that land while the header actions menu is open must not hide the chrome the menu is anchored to.
  // Both the tap that opens the menu and the one that dismisses it can also reach the lightbox's tap gesture, which
  // reports a tap late because it waits for a possible double tap. The dismissing tap starts while the menu is open,
  // so the gesture checks the shared value when the finger goes down. The opening tap starts before that and is
  // reported once the menu is open, so onTap checks the ref. Hiding the chrome then takes a second tap.
  const isMenuOpen = useSharedValue(false);
  const isMenuOpenRef = useRef(false);
  const onMenuVisibleChange = useCallback(
    (visible: boolean) => {
      isMenuOpen.set(visible);
      isMenuOpenRef.current = visible;
      if (visible) {
        setShowControls(true);
      }
    },
    [isMenuOpen],
  );
  const dismissSwipeTranslateY = useSharedValue(0);
  const isFlyingAway = useSharedValue(false);
  const isPagerDragging = useSharedValue(false);
  const activeIndexSV = useSharedValue(initialImageIndex);
  const isScaledSV = useSharedValue(false);
  const imageIndexRef = useLatestRef(imageIndex);

  const containerStyle = useAnimatedStyle(() => {
    if (openProgress.get() < 1) {
      return {
        pointerEvents: 'none',
        opacity: isAnimated ? 1 : 0,
      };
    }
    if (isFlyingAway.get()) {
      return {
        pointerEvents: 'none',
        opacity: 1,
      };
    }
    return {pointerEvents: 'auto', opacity: 1};
  });

  const backdropStyle = useAnimatedStyle(() => {
    const screenSize = measure(safeAreaRef);
    let opacity = 1;
    const openProgressValue = openProgress.get();
    if (openProgressValue < 1) {
      opacity = Math.sqrt(openProgressValue);
    } else if (screenSize && orientation === 'portrait') {
      const dragProgress = Math.min(Math.abs(dismissSwipeTranslateY.get()) / (screenSize.height / 2), 1);
      opacity -= dragProgress;
    }
    const factor = isIOS ? 100 : 50;
    return {
      opacity: Math.round(opacity * factor) / factor,
    };
  });

  const animatedHeaderStyle = useAnimatedStyle(() => {
    const show = showControls && dismissSwipeTranslateY.get() === 0;
    return {
      pointerEvents: show ? 'box-none' : 'none',
      opacity: withClampedSpring(show && openProgress.get() === 1 ? 1 : 0, FAST_SPRING),
      transform: [
        {
          translateY: withClampedSpring(show ? 0 : -30, FAST_SPRING),
        },
      ],
    };
  });
  const animatedFooterStyle = useAnimatedStyle(() => {
    const show = showControls && dismissSwipeTranslateY.get() === 0;
    return {
      flexGrow: 1,
      pointerEvents: show ? 'box-none' : 'none',
      opacity: withClampedSpring(show && openProgress.get() === 1 ? 1 : 0, FAST_SPRING),
      transform: [
        {
          translateY: withClampedSpring(show ? 0 : 30, FAST_SPRING),
        },
      ],
    };
  });

  const handleRequestClose = useCallback(() => {
    const idx = imageIndexRef.current;
    const activeRef = images[idx]?.thumbRef;
    if (isAnimated && activeRef) {
      scheduleOnUI(() => {
        'worklet';
        const rect = measure(activeRef);
        thumbRects.modify(rects => {
          'worklet';
          rects[idx] = rect;
          return rects;
        });
        scheduleOnRN(onRequestClose);
      });
    } else {
      onRequestClose();
    }
  }, [imageIndexRef, isAnimated, images, thumbRects, onRequestClose]);

  const onTap = useCallback(() => {
    if (isMenuOpenRef.current) {
      return;
    }
    setShowControls(show => !show);
  }, []);

  const onZoom = useCallback(
    (nextIsScaled: boolean) => {
      isScaledSV.set(nextIsScaled);
      setIsScaled(nextIsScaled);
      if (nextIsScaled) {
        setShowControls(false);
      }
    },
    [isScaledSV],
  );

  useAnimatedReaction(
    () => {
      const screenSize = measure(safeAreaRef);
      return !screenSize || Math.abs(dismissSwipeTranslateY.get()) > screenSize.height;
    },
    (isOut, wasOut) => {
      if (isOut && !wasOut) {
        // Stop the animation from blocking the screen forever.
        cancelAnimation(dismissSwipeTranslateY);
        onFlyAway();
      }
    },
  );

  return (
    <Animated.View testID={'lightbox-view'} style={[styles.container, containerStyle]}>
      <StatusBar barStyle={'light-content'} hidden={isScaled || !showControls} animated />
      <NavigationBar barStyle={'light-content'} />
      <Animated.View style={[styles.backdrop, backdropStyle]} renderToHardwareTextureAndroid />
      <PagerView
        scrollEnabled={!isScaled}
        initialPage={initialImageIndex}
        onPageSelected={(e: PagerViewOnPageSelectedEvent) => {
          const position = e.nativeEvent.position;
          activeIndexSV.set(position);
          isScaledSV.set(false);
          setImageIndex(prev => (prev === position ? prev : position));
          setPlayingIndex(prev => (prev === position ? prev : undefined));
          setIsScaled(prev => (prev ? false : prev));
        }}
        onPageScrollStateChanged={(e: PageScrollStateChangedNativeEvent) => {
          isPagerDragging.set(e.nativeEvent.pageScrollState !== 'idle');
        }}
        overdrag={true}
        style={styles.pager}>
        {images.map((imageSrc, i) => (
          <View key={`${i}-${imageSrc.uri}`}>
            <LightboxImage
              onTap={onTap}
              onZoom={onZoom}
              imageSrc={imageSrc}
              onRequestClose={handleRequestClose}
              isPagerDragging={isPagerDragging}
              isMenuOpen={isMenuOpen}
              activeIndexSV={activeIndexSV}
              isScaledSV={isScaledSV}
              safeAreaRef={safeAreaRef}
              isFlyingAway={isFlyingAway}
              dismissSwipeTranslateY={dismissSwipeTranslateY}
              openProgress={openProgress}
              thumbRects={thumbRects}
              imageIndex={i}
              isClosing={isClosing}
              paused={!autoPlay && playingIndex !== i}
              onAnimatedImage={onAnimatedImage}
            />
          </View>
        ))}
      </PagerView>
      <View style={styles.controls} pointerEvents={'box-none'}>
        <Animated.View style={animatedHeaderStyle} pointerEvents={'box-none'} renderToHardwareTextureAndroid>
          <Header
            onRequestClose={handleRequestClose}
            onPressShare={allowShare ? () => onPressShare(images[imageIndex]) : undefined}
            onPressSave={allowSave ? () => onPressSave(images[imageIndex]) : undefined}
            onPressInfo={() => setIsInfoVisible(visible => !visible)}
            onMenuVisibleChange={onMenuVisibleChange}
            imageCount={images.length}
            activeIndex={imageIndex}
          />
        </Animated.View>
        <Animated.View
          style={animatedFooterStyle}
          pointerEvents={'box-none'}
          renderToHardwareTextureAndroid={!isInfoVisible}>
          <Footer
            fileName={images[imageIndex].metadata.fileName}
            image={isInfoVisible ? images[imageIndex].metadata : undefined}
            animation={
              !autoPlay && animatedIndexes.has(imageIndex)
                ? {
                    isPlaying: playingIndex === imageIndex,
                    onToggle: () => setPlayingIndex(prev => (prev === imageIndex ? undefined : imageIndex)),
                  }
                : undefined
            }
            onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
          />
          <ImageViewerSnackbar message={viewerMessage} setMessage={setViewerMessage} bottomOffset={footerHeight} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/**
 * One pager page: open/close transforms plus the platform ImageItem.
 * Memoized so pager index/drag updates do not re-render offscreen pages.
 * Active page and zoom are SharedValues so the worklets can read them without a React render.
 */
const LightboxImage = memo(function LightboxImage({
  imageSrc,
  onTap,
  onZoom,
  onRequestClose,
  isPagerDragging,
  isMenuOpen,
  activeIndexSV,
  isScaledSV,
  isFlyingAway,
  safeAreaRef,
  openProgress,
  dismissSwipeTranslateY,
  thumbRects,
  imageIndex,
  isClosing,
  paused,
  onAnimatedImage,
}: {
  imageSrc: ImageSource;
  onRequestClose: () => void;
  onTap: () => void;
  onZoom: (scaled: boolean) => void;
  isPagerDragging: SharedValue<boolean>;
  isMenuOpen: SharedValue<boolean>;
  activeIndexSV: SharedValue<number>;
  isScaledSV: SharedValue<boolean>;
  isFlyingAway: SharedValue<boolean>;
  safeAreaRef: AnimatedRef<View>;
  openProgress: SharedValue<number>;
  dismissSwipeTranslateY: SharedValue<number>;
  thumbRects: SharedValue<Record<number, MeasuredDimensions | null>>;
  imageIndex: number;
  isClosing: boolean;
  paused: boolean;
  onAnimatedImage: (index: number) => void;
}) {
  const [fetchedDims, setFetchedDims] = useState<Dimensions | null>(null);
  const dims = fetchedDims ?? imageSrc.dimensions ?? imageSrc.thumbDimensions;
  let imageAspect: number | undefined;
  if (dims) {
    imageAspect = dims.width / dims.height;
    if (Number.isNaN(imageAspect)) {
      imageAspect = undefined;
    }
  }

  const handleAnimatedImage = useCallback(() => onAnimatedImage(imageIndex), [imageIndex, onAnimatedImage]);

  const {width: widthDelayedForJSThreadOnly, height: heightDelayedForJSThreadOnly} = useWindowDimensions();
  const measureSafeArea = useCallback(() => {
    'worklet';
    let safeArea: Rect | null = measure(safeAreaRef);
    if (!safeArea) {
      if (_WORKLET) {
        console.error('Expected to always be able to measure safe area.');
      }
      safeArea = {
        x: 0,
        y: 0,
        width: widthDelayedForJSThreadOnly,
        height: heightDelayedForJSThreadOnly,
      };
    }
    return safeArea;
  }, [safeAreaRef, heightDelayedForJSThreadOnly, widthDelayedForJSThreadOnly]);

  const {thumbRect: thumbRectJS, thumbBorderRadius} = imageSrc;
  const transforms = useDerivedValue<LightboxTransforms>(() => {
    'worklet';
    const openProgressValue = openProgress.get();
    const isActiveNow = activeIndexSV.get() === imageIndex;

    if (openProgressValue === 0) {
      return {
        isHidden: true,
        isResting: false,
        borderRadius: 0,
        scaleAndMoveTransform: [],
        cropFrameTransform: [],
        cropContentTransform: [],
      };
    }

    // Inactive pages at rest skip measure() so a gallery does not hit the UI
    // thread once per image on every frame.
    if (!isActiveNow && openProgressValue === 1) {
      return {
        isHidden: false,
        isResting: true,
        borderRadius: 0,
        scaleAndMoveTransform: [],
        cropFrameTransform: [],
        cropContentTransform: [],
      };
    }

    const safeArea = measureSafeArea();
    const dismissTranslateY = isActiveNow && openProgressValue === 1 ? dismissSwipeTranslateY.get() : 0;

    if (isActiveNow && imageAspect && openProgressValue < 1) {
      let thumbRect;
      if (_WORKLET) {
        thumbRect = thumbRects.get()[imageIndex];
      } else {
        thumbRect = thumbRectJS;
      }
      if (thumbRect) {
        return interpolateTransform(openProgressValue, thumbRect, safeArea, imageAspect, thumbBorderRadius);
      }
    }
    return {
      isHidden: false,
      isResting: dismissTranslateY === 0,
      borderRadius: 0,
      scaleAndMoveTransform: [{translateY: dismissTranslateY}],
      cropFrameTransform: [],
      cropContentTransform: [],
    };
  });

  const dismissSwipePan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-10, 10])
        .failOffsetX([-10, 10])
        .maxPointers(1)
        .onTouchesDown((_e, state) => {
          'worklet';
          if (isPagerDragging.get() || activeIndexSV.get() !== imageIndex || isScaledSV.get()) {
            state.fail();
          }
        })
        .onUpdate(e => {
          'worklet';
          if (
            openProgress.get() !== 1 ||
            isFlyingAway.get() ||
            isPagerDragging.get() ||
            activeIndexSV.get() !== imageIndex ||
            isScaledSV.get()
          ) {
            return;
          }
          dismissSwipeTranslateY.set(e.translationY);
        })
        .onEnd(e => {
          'worklet';
          if (
            openProgress.get() !== 1 ||
            isFlyingAway.get() ||
            isPagerDragging.get() ||
            activeIndexSV.get() !== imageIndex ||
            isScaledSV.get()
          ) {
            return;
          }
          if (Math.abs(e.velocityY) > 200) {
            isFlyingAway.set(true);
            if (dismissSwipeTranslateY.get() === 0) {
              // HACK: If the initial value is 0, withDecay() animation doesn't start.
              // This is a bug in Reanimated, but for now we'll work around it like this.
              dismissSwipeTranslateY.set(1);
            }
            dismissSwipeTranslateY.set(
              withDecay({
                velocity: e.velocityY,
                velocityFactor: Math.max(3500 / Math.abs(e.velocityY), 1), // Speed up if it's too slow.
                deceleration: 1, // Danger! This relies on the reaction below stopping it.
                reduceMotion: ReduceMotion.Never, // If this animation doesn't run, the image gets stuck - therefore override Reduce Motion
              }),
            );
          } else {
            dismissSwipeTranslateY.set(
              withSpring(0, {
                stiffness: 700,
                damping: 50,
                mass: 1,
                reduceMotion: ReduceMotion.Never,
              }),
            );
          }
        }),
    [activeIndexSV, dismissSwipeTranslateY, imageIndex, isFlyingAway, isPagerDragging, isScaledSV, openProgress],
  );

  return (
    <ImageItem
      imageSrc={imageSrc}
      onTap={onTap}
      onZoom={onZoom}
      onRequestClose={onRequestClose}
      onLoad={setFetchedDims}
      onAnimatedImage={handleAnimatedImage}
      paused={paused}
      isPagerDragging={isPagerDragging}
      isMenuOpen={isMenuOpen}
      measureSafeArea={measureSafeArea}
      imageAspect={imageAspect}
      imageDimensions={dims ?? undefined}
      dismissSwipePan={dismissSwipePan}
      transforms={transforms}
      isClosing={isClosing}
    />
  );
});

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
  screenHidden: {
    opacity: 0,
    pointerEvents: 'none',
  },
  container: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: '#000',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  controls: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    gap: 20,
    zIndex: 1,
    pointerEvents: 'box-none',
  },
  pager: {
    flex: 1,
  },
});

function interpolatePx(px: number, inputRange: readonly number[], outputRange: readonly number[]) {
  'worklet';
  const value = interpolate(px, inputRange, outputRange);
  return Math.round(value * PIXEL_RATIO) / PIXEL_RATIO;
}

function interpolateTransform(
  progress: number,
  thumbnailDims: {
    pageX: number;
    width: number;
    pageY: number;
    height: number;
  },
  safeArea: {width: number; height: number; x: number; y: number},
  imageAspect: number,
  thumbBorderRadius?: number,
): {
  scaleAndMoveTransform: Transform;
  cropFrameTransform: Transform;
  cropContentTransform: Transform;
  borderRadius: number;
  isResting: boolean;
  isHidden: boolean;
} {
  'worklet';
  const thumbAspect = thumbnailDims.width / thumbnailDims.height;
  let uncroppedInitialWidth;
  let uncroppedInitialHeight;
  if (imageAspect > thumbAspect) {
    uncroppedInitialWidth = thumbnailDims.height * imageAspect;
    uncroppedInitialHeight = thumbnailDims.height;
  } else {
    uncroppedInitialWidth = thumbnailDims.width;
    uncroppedInitialHeight = thumbnailDims.width / imageAspect;
  }
  const safeAreaAspect = safeArea.width / safeArea.height;
  let finalWidth;
  let finalHeight;
  if (safeAreaAspect > imageAspect) {
    finalWidth = safeArea.height * imageAspect;
    finalHeight = safeArea.height;
  } else {
    finalWidth = safeArea.width;
    finalHeight = safeArea.width / imageAspect;
  }
  const initialScale = Math.min(uncroppedInitialWidth / finalWidth, uncroppedInitialHeight / finalHeight);
  const croppedFinalWidth = thumbnailDims.width / initialScale;
  const croppedFinalHeight = thumbnailDims.height / initialScale;
  const screenCenterX = safeArea.width / 2;
  const screenCenterY = safeArea.height / 2;
  const thumbnailSafeAreaX = thumbnailDims.pageX - safeArea.x;
  const thumbnailSafeAreaY = thumbnailDims.pageY - safeArea.y;
  const thumbnailCenterX = thumbnailSafeAreaX + thumbnailDims.width / 2;
  const thumbnailCenterY = thumbnailSafeAreaY + thumbnailDims.height / 2;
  const initialTranslateX = thumbnailCenterX - screenCenterX;
  const initialTranslateY = thumbnailCenterY - screenCenterY;
  const scale = interpolate(progress, [0, 1], [initialScale, 1]);
  const translateX = interpolatePx(progress, [0, 1], [initialTranslateX, 0]);
  const translateY = interpolatePx(progress, [0, 1], [initialTranslateY, 0]);
  const cropScaleX = interpolate(progress, [0, 1], [croppedFinalWidth / finalWidth, 1]);
  const cropScaleY = interpolate(progress, [0, 1], [croppedFinalHeight / finalHeight, 1]);
  // The border radius in the source thumbnail needs to be scaled to account
  // for the crop frame and overall scale so it visually matches at progress=0.
  const sourceBorderRadius = thumbBorderRadius ?? 0;
  const initialCropScaleX = croppedFinalWidth / finalWidth;
  const borderRadius = interpolate(progress, [0, 1], [sourceBorderRadius / (initialScale * initialCropScaleX), 0]);

  return {
    isHidden: false,
    isResting: progress === 1,
    scaleAndMoveTransform: [{translateX}, {translateY}, {scale}],
    cropFrameTransform: [{scaleX: cropScaleX}, {scaleY: cropScaleY}],
    cropContentTransform: [{scaleX: 1 / cropScaleX}, {scaleY: 1 / cropScaleY}],
    borderRadius,
  };
}

function withClampedSpring<T extends AnimatableValue>(value: T, config: WithSpringConfig): T {
  'worklet';
  return withSpring(value, {...config, overshootClamping: true});
}

// We have to do this because we can't trust RN's rAF to fire in order.
// https://github.com/facebook/react-native/issues/48005
let isFrameScheduled = false;
let pendingFrameCallbacks: Array<() => void> = [];
function rAF_FIXED(callback: () => void) {
  pendingFrameCallbacks.push(callback);
  if (!isFrameScheduled) {
    isFrameScheduled = true;
    requestAnimationFrame(() => {
      const callbacks = pendingFrameCallbacks.slice();
      isFrameScheduled = false;
      pendingFrameCallbacks = [];
      let hasError = false;
      let error;
      for (let i = 0; i < callbacks.length; i++) {
        try {
          callbacks[i]();
        } catch (e) {
          hasError = true;
          error = e;
        }
      }
      if (hasError) {
        throw error;
      }
    });
  }
}
