import React, {type PropsWithChildren, useCallback} from 'react';
import {StyleSheet} from 'react-native';
import Swipeable, {type SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {ReduceMotion, type SharedValue, useAnimatedStyle, useReducedMotion} from 'react-native-reanimated';

import {SwipeGrip} from '#src/Components/Swipeables/SwipeGrip';
import {useConfig} from '#src/Context/Contexts/ConfigContext';

export type RenderPanelFunction = (
  progress: SharedValue<number>,
  translation: SharedValue<number>,
  swipeableMethods: SwipeableMethods,
) => React.ReactNode;

export interface BaseSwipeableProps extends PropsWithChildren {
  enabled?: boolean;
  renderLeftPanel?: RenderPanelFunction;
  renderRightPanel?: RenderPanelFunction;
}

/**
 * Settle animation used when the system has animations turned off (Android: "Remove animations",
 * or Developer options > Transition animation scale = off).
 *
 * ReanimatedSwipeable settles with `reduceMotion: ReduceMotion.System`, which under reduced motion
 * turns the spring into a single synchronous value set with no animation frame requested. On
 * Android that lone update is not flushed to the screen: a row released part-way stays frozen at
 * the release position until something unrelated (a re-render, another touch) triggers a flush,
 * then jumps open or closed. Measured on a Pixel 11 Pro: 300ms+ frozen, versus 8ms to the first
 * spring frame with animations on.
 *
 * Opting out of the reduced-motion shortcut and using a spring stiff enough to land within a frame
 * keeps the "no animation" look while going through the animation-frame path, which does flush.
 */
const REDUCED_MOTION_ANIMATION_OPTIONS = {
  reduceMotion: ReduceMotion.Never,
  mass: 1,
  damping: 2000,
  stiffness: 1000000,
};

const styles = StyleSheet.create({
  left: {flexDirection: 'row'},
  // The library lays the right side out from the edge inward.
  right: {flexDirection: 'row-reverse'},
});

interface SwipePanelProps extends PropsWithChildren {
  side: 'left' | 'right';
  translation: SharedValue<number>;
}

/**
 * One side's buttons, hidden unless the row is moved off them. The two sides are drawn on top of each other behind the
 * row, so where both are wide the other side's buttons would cover these.
 */
const SwipePanel = ({side, translation, children}: SwipePanelProps) => {
  const visibleStyle = useAnimatedStyle(() => ({
    opacity: (side === 'left' ? translation.value > 0 : translation.value < 0) ? 1 : 0,
  }));
  return <Animated.View style={[styles[side], visibleStyle]}>{children}</Animated.View>;
};

/**
 * Shared wrapper around RNGH's ReanimatedSwipeable for list rows. Swaps the left and right panels
 * when the reverse swipe orientation preference is set and disables overshoot. Each side with a panel gets a grip on the
 * row while swiping is on, unless the user has turned grips off, so only pass a panel that renders a button. Implementors must
 * pass a `key` (the item id) so a recycled list cell remounts closed instead of showing the
 * previous item's open state.
 */
export const BaseSwipeable = ({enabled = true, children, renderRightPanel, renderLeftPanel}: BaseSwipeableProps) => {
  const {appConfig} = useConfig();
  const reducedMotion = useReducedMotion();
  const reversed = appConfig.userPreferences.reverseSwipeOrientation;
  const showGrip = enabled && appConfig.userPreferences.showSwipeGrip;
  const leftPanel = reversed ? renderRightPanel : renderLeftPanel;
  const rightPanel = reversed ? renderLeftPanel : renderRightPanel;

  const renderLeftActions = useCallback<RenderPanelFunction>(
    (progress, translation, methods) => (
      <SwipePanel side={'left'} translation={translation}>
        {leftPanel?.(progress, translation, methods)}
      </SwipePanel>
    ),
    [leftPanel],
  );
  const renderRightActions = useCallback<RenderPanelFunction>(
    (progress, translation, methods) => (
      <SwipePanel side={'right'} translation={translation}>
        {rightPanel?.(progress, translation, methods)}
      </SwipePanel>
    ),
    [rightPanel],
  );

  return (
    <Swipeable
      enabled={enabled}
      dragOffsetFromLeft={20}
      dragOffsetFromRight={-20}
      renderRightActions={rightPanel && renderRightActions}
      renderLeftActions={leftPanel && renderLeftActions}
      animationOptions={reducedMotion ? REDUCED_MOTION_ANIMATION_OPTIONS : undefined}
      overshootRight={false}
      overshootLeft={false}>
      {children}
      {showGrip && leftPanel && <SwipeGrip side={'left'} />}
      {showGrip && rightPanel && <SwipeGrip side={'right'} />}
    </Swipeable>
  );
};
