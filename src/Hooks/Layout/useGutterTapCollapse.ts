import {type ComponentRef, useCallback, useRef} from 'react';
import type {GestureResponderEvent, View} from 'react-native';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {isLeftGutterTap, isTapMovement} from '#src/Libraries/Layout/ContentGutter';

interface TapStart {
  identifier: number;
  pageX: number;
  pageY: number;
  /** Window x of the container's left edge and its width, filled in by the measure that starts with the touch. */
  originX?: number;
  containerWidth?: number;
}

/**
 * Collapses the docked rail when a tap lands in the empty strip left of the content column (Layout.md 7.8). It uses
 * plain React Native touch events on the container, which observe touches bubbling up from children without ever
 * becoming the responder, so scrolling, pull-to-refresh, touchables and the stack's back swipe are untouched: a
 * scroll or swipe takes over the touch and cancels it, and a drag past the tap slop is not a tap. Hit-testing is
 * `isLeftGutterTap`. Spread the returned handlers and `ref` on the container; pass `enabled` false to make them inert.
 */
export const useGutterTapCollapse = ({
  enabled,
  columnMaxWidth,
}: {
  enabled: boolean;
  columnMaxWidth: number | undefined;
}) => {
  const {setRailExpanded} = useDrawer();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const start = useRef<TapStart | undefined>(undefined);

  /** Remembers where a single-finger touch began and measures the container, in the window's coordinates. */
  const onTouchStart = useCallback(
    (event: GestureResponderEvent) => {
      start.current = undefined;
      const {touches, identifier, pageX, pageY} = event.nativeEvent;
      if (!enabled || touches.length !== 1) {
        return;
      }
      const tapStart: TapStart = {identifier, pageX, pageY};
      start.current = tapStart;
      ref.current?.measureInWindow((x: number, _y: number, width: number) => {
        tapStart.originX = x;
        tapStart.containerWidth = width;
      });
    },
    [enabled],
  );

  /** Collapses the rail if the finger lifted in place inside the left gutter. */
  const onTouchEnd = useCallback(
    (event: GestureResponderEvent) => {
      const tapStart = start.current;
      start.current = undefined;
      const {touches, identifier, pageX, pageY} = event.nativeEvent;
      if (
        !enabled ||
        !tapStart ||
        touches.length > 0 ||
        identifier !== tapStart.identifier ||
        tapStart.originX === undefined ||
        tapStart.containerWidth === undefined ||
        !isTapMovement({dx: pageX - tapStart.pageX, dy: pageY - tapStart.pageY})
      ) {
        return;
      }
      if (
        isLeftGutterTap({x: tapStart.pageX - tapStart.originX, containerWidth: tapStart.containerWidth, columnMaxWidth})
      ) {
        setRailExpanded?.(false);
      }
    },
    [enabled, columnMaxWidth, setRailExpanded],
  );

  /** A cancelled touch (a scroll or swipe took it over) is never a tap. */
  const onTouchCancel = useCallback(() => {
    start.current = undefined;
  }, []);

  return {ref, onTouchStart, onTouchEnd, onTouchCancel};
};
