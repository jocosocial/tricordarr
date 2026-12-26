import {useIsFocused} from '@react-navigation/native';
import {type ComponentRef, useCallback, useEffect, useRef, useState} from 'react';
import {PixelRatio, type ScrollView} from 'react-native';

import {getRailGestureExclusionRect} from '#src/Libraries/Layout/NavRail';
import {isAndroid} from '#src/Libraries/Platform/Detection';

import NativeTricordarrModule from '#specs/NativeTricordarrModule';

interface ListWindowRect {
  top: number;
  height: number;
}

/**
 * Reserves part of the tablet rail from Android's system Back gesture, so a swipe that starts at the screen's left edge
 * drags the rail instead of going Back. Gesture navigation claims roughly the left 24-32dp, which is inside the rail,
 * and the system honors at most 200dp of exclusion height per edge. The band is the vertical middle of the rail's
 * scrolling list (see `getRailGestureExclusionRect`): where a thumb rests, and clear of the header and footer where the
 * system gesture still applies. Android only; it clears the exclusion while a root-stack screen covers the tabs and
 * when the rail unmounts.
 *
 * Attach `listRef` and `onListLayout` to the rail's list view. `railWidth` is the settled width (inset included), not
 * the animated one, so the native call is not made every frame of a drag.
 */
export const useRailGestureExclusion = (railWidth: number) => {
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [listRect, setListRect] = useState<ListWindowRect>();
  // The rail is drawn over the tab navigator, so this is whether the tabs' root-stack screen is the one showing.
  const isFocused = useIsFocused();

  // Window coordinates (dp) of the list, re-measured whenever it lays out (rotation, header height, insets).
  const onListLayout = useCallback(() => {
    if (!isAndroid) {
      return;
    }
    listRef.current?.measureInWindow((_x, y, _width, height) => {
      setListRect(previous => (previous?.top === y && previous.height === height ? previous : {top: y, height}));
    });
  }, []);

  useEffect(() => {
    if (!isAndroid) {
      return;
    }
    // The exclusion is window-wide and the tabs stay mounted under a root-stack screen (Lighter, setup), so it is
    // withdrawn while one covers them or that screen would lose the edge Back swipe in the band.
    if (!isFocused) {
      NativeTricordarrModule.clearGestureExclusionRect();
      return;
    }
    if (!listRect) {
      return;
    }
    const rect = getRailGestureExclusionRect({
      listTop: listRect.top,
      listHeight: listRect.height,
      railWidth,
      density: PixelRatio.get(),
    });
    if (!rect) {
      return;
    }
    NativeTricordarrModule.setGestureExclusionRect(rect.left, rect.top, rect.right, rect.bottom);
  }, [isFocused, listRect, railWidth]);

  useEffect(() => {
    if (!isAndroid) {
      return;
    }
    return () => NativeTricordarrModule.clearGestureExclusionRect();
  }, []);

  return {listRef, onListLayout};
};
