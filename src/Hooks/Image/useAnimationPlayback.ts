import type {OnLoadEvent} from '@d11/react-native-fast-image';
import {useCallback, useState} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';

/**
 * Whether an image may move. With auto-play off an animated image stays still until the user
 * presses play, and that choice lasts only while the same image stays in view.
 *
 * `imageKey` identifies the image, so a recycled list row or the next lightbox page starts paused.
 */
export const useAnimationPlayback = (imageKey: string | undefined) => {
  const {appConfig} = useConfig();
  const autoPlay = appConfig.userPreferences.autoPlayAnimatedImages;
  const [animatedKey, setAnimatedKey] = useState<string>();
  const [playingKey, setPlayingKey] = useState<string>();

  // Forget the choice as soon as another image takes this place, so coming back to it starts paused.
  if (playingKey !== undefined && (playingKey !== imageKey || autoPlay)) {
    setPlayingKey(undefined);
  }

  const isPlaying = imageKey !== undefined && playingKey === imageKey;

  /** Learns from a load whether this image is one that moves. */
  const onLoad = useCallback(
    (event: OnLoadEvent) => {
      if (event.nativeEvent.isAnimated) {
        setAnimatedKey(imageKey);
      }
    },
    [imageKey],
  );

  const toggle = useCallback(() => setPlayingKey(current => (current === imageKey ? undefined : imageKey)), [imageKey]);

  const stop = useCallback(() => setPlayingKey(undefined), []);

  return {
    paused: !autoPlay && !isPlaying,
    showControls: !autoPlay && imageKey !== undefined && animatedKey === imageKey,
    isPlaying,
    onLoad,
    toggle,
    stop,
  };
};
