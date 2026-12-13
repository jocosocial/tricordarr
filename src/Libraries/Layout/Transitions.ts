import type {
  StackCardInterpolatedStyle,
  StackCardInterpolationProps,
  StackNavigationOptions,
} from '@react-navigation/stack';
import {Animated, Easing} from 'react-native';

import type {NavChrome} from '#src/Libraries/Layout/ShellLayout';

/** One direction of a stack transition's timing. */
type TransitionSpec = NonNullable<StackNavigationOptions['transitionSpec']>['open'];

/**
 * How a screen pushed onto a stack animates on the tablet rail chrome (Layout.md section 7.4). The phone's full-width slide
 * crosses a lot of screen on a tablet, so tablets get a short slide with a fade instead.
 * - `slideFade`: the incoming card slides a short way in while it fades in; the card beneath fades slightly.
 * - `none`: no animation.
 */
export type TabletPushAnimation = 'slideFade' | 'none';

/**
 * THE switch for the tablet push animation. Changing it is the only edit needed. Phones (the bottom bar chrome) always
 * keep React Navigation's platform default whatever this says.
 */
export const TABLET_PUSH_ANIMATION: TabletPushAnimation = 'slideFade';

/** How long a push or pop takes. */
export const TABLET_PUSH_DURATION_MS = 250;

/** The slide distance is this fraction of the screen width, kept within the min and max below. */
const SLIDE_FRACTION = 0.08;
const SLIDE_MIN = 60;
const SLIDE_MAX = 80;

/** How opaque the card beneath is once the new one has fully arrived. */
const UNDERLYING_OPACITY = 0.85;

/** How far the incoming card travels, in dp: subtle on any tablet width. */
export const getSlideDistance = (screenWidth: number): number =>
  Math.min(SLIDE_MAX, Math.max(SLIDE_MIN, screenWidth * SLIDE_FRACTION));

/**
 * The card style for the slide-and-fade push. The incoming card moves from `getSlideDistance` to 0 while its opacity
 * goes 0 to 1, and the card it covers dims slightly. Driven by `progress`, so it runs backward on a pop and follows
 * the finger on the iOS back swipe.
 */
export const forSlideFade = ({
  current,
  next,
  inverted,
  layouts: {screen},
}: StackCardInterpolationProps): StackCardInterpolatedStyle => {
  const translateX = Animated.multiply(
    current.progress.interpolate({
      inputRange: [0, 1],
      outputRange: [getSlideDistance(screen.width), 0],
      extrapolate: 'clamp',
    }),
    inverted,
  );
  const ownOpacity = current.progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const opacity = next
    ? Animated.multiply(
        ownOpacity,
        next.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [1, UNDERLYING_OPACITY],
          extrapolate: 'clamp',
        }),
      )
    : ownOpacity;

  return {cardStyle: {opacity, transform: [{translateX}]}};
};

const SLIDE_FADE_OPEN_SPEC: TransitionSpec = {
  animation: 'timing',
  config: {duration: TABLET_PUSH_DURATION_MS, easing: Easing.out(Easing.cubic)},
};

const SLIDE_FADE_CLOSE_SPEC: TransitionSpec = {
  animation: 'timing',
  config: {duration: TABLET_PUSH_DURATION_MS, easing: Easing.in(Easing.cubic)},
};

/**
 * The stack screen options that give a chrome its push animation, merged into the shared `screenOptions` so every stack
 * gets them. Phones get nothing (the platform default stays), the rail chrome gets what `animation` selects.
 */
export const getTabletPushOptions = (
  navChrome: NavChrome,
  animation: TabletPushAnimation = TABLET_PUSH_ANIMATION,
): StackNavigationOptions => {
  if (navChrome === 'bottomBar') {
    return {};
  }
  if (animation === 'none') {
    return {animation: 'none'};
  }
  return {
    cardStyleInterpolator: forSlideFade,
    transitionSpec: {open: SLIDE_FADE_OPEN_SPEC, close: SLIDE_FADE_CLOSE_SPEC},
  };
};
