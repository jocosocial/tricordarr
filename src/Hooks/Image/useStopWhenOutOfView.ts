import {NavigationContext} from '@react-navigation/native';
import {type RefObject, useContext, useEffect} from 'react';
import type {ViewInstance} from 'react-native';
import {useSafeAreaFrame} from 'react-native-safe-area-context';

import {useLightbox} from '#src/Components/Lightbox/state';
import {useImageViewports} from '#src/Context/Contexts/ImageViewportContext';
import {isRectInView, type ViewRect} from '#src/Libraries/ImageVisibility';

/** How often a playing image checks that it can still be seen. */
const CHECK_INTERVAL_MS = 250;

/** A view's place in the window, or undefined if it isn't laid out. */
const measureRect = (view: ViewInstance | null) =>
  new Promise<ViewRect | undefined>(resolve => {
    if (!view) {
      resolve(undefined);
      return;
    }
    view.measureInWindow((x, y, width, height) => resolve({x, y, width, height}));
  });

/**
 * Calls `onStop` once the view can no longer be seen: scrolled off the screen or out of its list or
 * gallery, behind the lightbox, or on a screen the user has left.
 *
 * Lists keep rows mounted well past the screen, so this measures rather than waiting for an unmount.
 */
export const useStopWhenOutOfView = (ref: RefObject<ViewInstance | null>, onStop: () => void) => {
  const viewports = useImageViewports();
  const navigation = useContext(NavigationContext);
  const {activeLightbox} = useLightbox();
  const {width, height} = useSafeAreaFrame();

  useEffect(() => navigation?.addListener('blur', onStop), [navigation, onStop]);

  useEffect(() => {
    if (activeLightbox) {
      onStop();
    }
  }, [activeLightbox, onStop]);

  useEffect(() => {
    let isCurrent = true;
    const check = async () => {
      const [target, ...clips] = await Promise.all([ref, ...viewports].map(viewRef => measureRect(viewRef.current)));
      const window = {x: 0, y: 0, width, height};
      if (isCurrent && !isRectInView(target, [window, ...clips])) {
        onStop();
      }
    };
    const timer = setInterval(() => {
      void check();
    }, CHECK_INTERVAL_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [height, onStop, ref, viewports, width]);
};
