/**
 * Copyright (c) JOB TODAY S.A. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import FastImage from '@d11/react-native-fast-image';
import {memo, useMemo, useState} from 'react';
import {ActivityIndicator, StyleSheet} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {useSafeAreaFrame} from 'react-native-safe-area-context';
import {scheduleOnRN} from 'react-native-worklets';

import type {Dimensions as ImageDimensions, ImageSource, LightboxTransforms} from '#src/Components/Lightbox/types';
import {useNonReactiveCallback} from '#src/Hooks/Util/useNonReactiveCallback';

const MAX_ORIGINAL_IMAGE_ZOOM = 2;
const MIN_SCREEN_ZOOM = 2;

type Props = {
  imageSrc: ImageSource;
  onRequestClose: () => void;
  onTap: () => void;
  onZoom: (scaled: boolean) => void;
  onLoad: (dims: ImageDimensions) => void;
  /** Told when the loaded image turns out to be an animated one. */
  onAnimatedImage: () => void;
  /** Holds an animated image still. */
  paused: boolean;
  isPagerDragging: SharedValue<boolean>;
  /** The header actions menu is open. A single tap that starts then only dismisses the menu. */
  isMenuOpen: SharedValue<boolean>;
  measureSafeArea: () => {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  imageAspect: number | undefined;
  imageDimensions: ImageDimensions | undefined;
  dismissSwipePan: ReturnType<typeof Gesture.Pan>;
  transforms: Readonly<SharedValue<LightboxTransforms>>;
  /** The lightbox was dismissed and is playing its close animation before unmounting. */
  isClosing: boolean;
};

const ImageItem = ({
  imageSrc,
  onTap,
  onZoom,
  onLoad,
  onAnimatedImage,
  paused,
  isMenuOpen,
  measureSafeArea,
  imageAspect,
  imageDimensions,
  dismissSwipePan,
  transforms,
  isClosing,
}: Props) => {
  const scrollViewRef = useAnimatedRef<Animated.ScrollView>();
  const [scaled, setScaled] = useState(false);
  const isDragging = useSharedValue(false);
  const screenSizeDelayedForJSThreadOnly = useSafeAreaFrame();
  const maxZoomScale = Math.max(
    MIN_SCREEN_ZOOM,
    imageDimensions ? (imageDimensions.width / screenSizeDelayedForJSThreadOnly.width) * MAX_ORIGINAL_IMAGE_ZOOM : 1,
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll(e) {
      'worklet';
      const nextIsScaled = (e.zoomScale ?? 1) > 1;
      if (scaled !== nextIsScaled) {
        scheduleOnRN(handleZoom, nextIsScaled);
      }
    },
    onBeginDrag() {
      'worklet';
      isDragging.value = true;
    },
    onEndDrag() {
      'worklet';
      isDragging.value = false;
    },
  });

  function handleZoom(nextIsScaled: boolean) {
    onZoom(nextIsScaled);
    setScaled(nextIsScaled);
  }

  /** Zooms the scroll view to a rect in screen coordinates. Runs on the JS thread from the double-tap worklet. */
  const zoomTo = useNonReactiveCallback((nextZoomRect: {x: number; y: number; width: number; height: number}) => {
    const scrollResponderRef = scrollViewRef?.current?.getScrollResponder();
    scrollResponderRef?.scrollResponderZoomTo({
      ...nextZoomRect, // This rect is in screen coordinates
      animated: true,
    });
  });

  const singleTap = Gesture.Tap()
    .onTouchesDown((_e, state) => {
      'worklet';
      if (isMenuOpen.get()) {
        state.fail();
      }
    })
    .onEnd(() => {
      'worklet';
      scheduleOnRN(onTap);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(e => {
      'worklet';
      const screenSize = measureSafeArea();
      const {absoluteX, absoluteY} = e;
      let nextZoomRect = {
        x: 0,
        y: 0,
        width: screenSize.width,
        height: screenSize.height,
      };
      const willZoom = !scaled;
      if (willZoom) {
        nextZoomRect = getZoomRectAfterDoubleTap(imageAspect, absoluteX, absoluteY, screenSize);
      }
      scheduleOnRN(zoomTo, nextZoomRect);
    });

  const composedGesture = Gesture.Exclusive(dismissSwipePan, doubleTap, singleTap);

  const containerStyle = useAnimatedStyle(() => {
    const {scaleAndMoveTransform, isHidden} = transforms.get();
    return {
      flex: 1,
      transform: scaleAndMoveTransform,
      opacity: isHidden ? 0 : 1,
    };
  });

  const imageCropStyle = useAnimatedStyle(() => {
    const screenSize = measureSafeArea();
    const {cropFrameTransform, borderRadius: br} = transforms.get();
    return {
      overflow: 'hidden',
      transform: cropFrameTransform,
      borderRadius: br,
      width: screenSize.width,
      maxHeight: screenSize.height,
      alignSelf: 'center',
    };
  });

  const imageStyle = useAnimatedStyle(() => {
    const {cropContentTransform} = transforms.get();
    return {
      transform: cropContentTransform,
      width: '100%',
    };
  });

  /*
   * When the aspect ratio is unknown until onLoad fires, these layout props
   * change after mount. They must be applied via a React render rather than
   * useAnimatedStyle
   */
  const imageLayoutStyle = {
    aspectRatio: imageAspect ?? 1 /* force onLoad */,
    opacity: imageAspect === undefined ? 0 : 1,
  };

  const [showLoader, setShowLoader] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  useAnimatedReaction(
    () => {
      return transforms.get().isResting && !hasLoaded;
    },
    (show, prevShow) => {
      if (!prevShow && show) {
        scheduleOnRN(setShowLoader, true);
      } else if (prevShow && !show) {
        scheduleOnRN(setShowLoader, false);
      }
    },
  );

  const type = imageSrc.type;
  const borderRadius = type === 'circle-avi' ? 1e5 : type === 'rect-avi' ? 20 : 0;
  const fastImageStyle = useMemo(
    () =>
      StyleSheet.create({
        image: {
          flex: 1,
          borderRadius,
        },
      }).image,
    [borderRadius],
  );

  const scrollViewProps = useAnimatedProps(() => ({
    // Don't allow bounce at 1:1 rest so it can be swiped away.
    bounces: scaled || isDragging.value,
  }));

  // Off while closing so the native view is recycled without it. React Native's iOS
  // prepareForRecycle zeroes contentInset and then resets the frame, which re-runs centering while
  // the stale flag is still set. That puts this image's centering inset back, and the next
  // ScrollView to reuse the view (often an actions menu) opens with its content pushed out of
  // sight. Turning the flag off does not recompute the inset, so nothing moves during the close.
  const centerContent = !isClosing;

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.ScrollView
        ref={scrollViewRef}
        pinchGestureEnabled
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        maximumZoomScale={maxZoomScale}
        onScroll={scrollHandler}
        style={containerStyle}
        animatedProps={scrollViewProps}
        centerContent={centerContent}>
        {showLoader && <ActivityIndicator size={'small'} color={'#FFF'} style={styles.loading} />}
        <Animated.View style={[imageCropStyle, imageLayoutStyle]}>
          <Animated.View style={[imageStyle, imageLayoutStyle]}>
            <FastImage
              resizeMode={FastImage.resizeMode.contain}
              source={imageSrc.source}
              paused={paused}
              style={fastImageStyle}
              accessibilityLabel={imageSrc.alt}
              onLoad={
                hasLoaded
                  ? undefined
                  : e => {
                      setHasLoaded(true);
                      if (e.nativeEvent.isAnimated) {
                        onAnimatedImage();
                      }
                      onLoad({width: e.nativeEvent.width, height: e.nativeEvent.height});
                    }
              }
            />
          </Animated.View>
        </Animated.View>
      </Animated.ScrollView>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

const getZoomRectAfterDoubleTap = (
  imageAspect: number | undefined,
  touchX: number,
  touchY: number,
  screenSize: {width: number; height: number},
): {
  x: number;
  y: number;
  width: number;
  height: number;
} => {
  'worklet';
  if (!imageAspect) {
    return {
      x: 0,
      y: 0,
      width: screenSize.width,
      height: screenSize.height,
    };
  }

  // First, let's figure out how much we want to zoom in.
  // We want to try to zoom in at least close enough to get rid of black bars.
  const screenAspect = screenSize.width / screenSize.height;
  const zoom = Math.max(imageAspect / screenAspect, screenAspect / imageAspect, MIN_SCREEN_ZOOM);
  // Unlike in the Android version, we don't constrain the *max* zoom level here.
  // Instead, this is done in the ScrollView props so that it constraints pinch too.

  // Next, we'll be calculating the rectangle to "zoom into" in screen coordinates.
  // We already know the zoom level, so this gives us the rectangle size.
  let rectWidth = screenSize.width / zoom;
  let rectHeight = screenSize.height / zoom;

  // Before we settle on the zoomed rect, figure out the safe area it has to be inside.
  // We don't want to introduce new black bars or make existing black bars unbalanced.
  let minX = 0;
  let minY = 0;
  let maxX = screenSize.width - rectWidth;
  let maxY = screenSize.height - rectHeight;
  if (imageAspect >= screenAspect) {
    // The image has horizontal black bars. Exclude them from the safe area.
    const renderedHeight = screenSize.width / imageAspect;
    const horizontalBarHeight = (screenSize.height - renderedHeight) / 2;
    minY += horizontalBarHeight;
    maxY -= horizontalBarHeight;
  } else {
    // The image has vertical black bars. Exclude them from the safe area.
    const renderedWidth = screenSize.height * imageAspect;
    const verticalBarWidth = (screenSize.width - renderedWidth) / 2;
    minX += verticalBarWidth;
    maxX -= verticalBarWidth;
  }

  // Finally, we can position the rect according to its size and the safe area.
  let rectX;
  if (maxX >= minX) {
    // Content fills the screen horizontally so we have horizontal wiggle room.
    // Try to keep the tapped point under the finger after zoom.
    rectX = touchX - touchX / zoom;
    rectX = Math.min(rectX, maxX);
    rectX = Math.max(rectX, minX);
  } else {
    // Keep the rect centered on the screen so that black bars are balanced.
    rectX = screenSize.width / 2 - rectWidth / 2;
  }
  let rectY;
  if (maxY >= minY) {
    // Content fills the screen vertically so we have vertical wiggle room.
    // Try to keep the tapped point under the finger after zoom.
    rectY = touchY - touchY / zoom;
    rectY = Math.min(rectY, maxY);
    rectY = Math.max(rectY, minY);
  } else {
    // Keep the rect centered on the screen so that black bars are balanced.
    rectY = screenSize.height / 2 - rectHeight / 2;
  }

  return {
    x: rectX,
    y: rectY,
    height: rectHeight,
    width: rectWidth,
  };
};

export default memo(ImageItem);
