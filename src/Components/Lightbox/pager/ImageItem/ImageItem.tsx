// default implementation fallback for web

import {memo} from 'react';
import {View} from 'react-native';
import type {Gesture} from 'react-native-gesture-handler';
import type {SharedValue} from 'react-native-reanimated';

import type {Dimensions as ImageDimensions, ImageSource, LightboxTransforms} from '#src/Components/Lightbox/types';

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

const ImageItem = (_props: Props) => {
  return <View />;
};

export default memo(ImageItem);
