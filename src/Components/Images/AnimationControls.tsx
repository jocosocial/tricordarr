import React, {type RefObject, useMemo, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, TouchableOpacity, View, type ViewInstance} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useStopWhenOutOfView} from '#src/Hooks/Image/useStopWhenOutOfView';

/** Smaller images, such as a draft's attachment preview, have no room for a button. */
const MIN_CONTROLS_SIDE = 72;

interface AnimationControlsProps {
  isPlaying: boolean;
  onToggle: () => void;
  onStop: () => void;
}

/** Watches for the image leaving view. Mounted only while playing, so still images cost nothing. */
const StopWhenOutOfView = ({target, onStop}: {target: RefObject<ViewInstance | null>; onStop: () => void}) => {
  useStopWhenOutOfView(target, onStop);
  return null;
};

/**
 * Play and pause over an animated image: a large play button in the middle while it is still, and a
 * small pause button in the bottom-left corner while it moves. The left side stays visible when a
 * gallery shows only part of the next image.
 *
 * Fills its parent, so put it in a view the size of the image.
 */
export const AnimationControls = ({isPlaying, onToggle, onStop}: AnimationControlsProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const target = React.useRef<ViewInstance>(null);
  const [hasRoom, setHasRoom] = useState(false);

  const handleLayout = (event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    setHasRoom(Math.min(width, height) >= MIN_CONTROLS_SIDE);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        fill: {
          ...StyleSheet.absoluteFill,
        },
        playArea: {
          ...StyleSheet.absoluteFill,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
        playCircle: {
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
        },
        pauseArea: {
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: 44,
          height: 44,
        },
        pauseCircle: {
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
        },
      }),
    [commonStyles],
  );

  return (
    <View ref={target} collapsable={false} style={styles.fill} pointerEvents={'box-none'} onLayout={handleLayout}>
      {!hasRoom ? null : isPlaying ? (
        <TouchableOpacity
          testID={'animationPause-button'}
          accessibilityRole={'button'}
          accessibilityLabel={'Pause animation'}
          style={styles.pauseArea}
          onPress={onToggle}>
          <View style={styles.pauseCircle}>
            <AppIcon icon={AppIcons.animationPause} color={theme.colors.constantWhite} small={true} />
          </View>
        </TouchableOpacity>
      ) : (
        <View style={styles.playArea} pointerEvents={'box-none'}>
          <TouchableOpacity
            testID={'animationPlay-button'}
            accessibilityRole={'button'}
            accessibilityLabel={'Play animation'}
            style={styles.playCircle}
            onPress={onToggle}>
            <AppIcon icon={AppIcons.animationPlay} color={theme.colors.constantWhite} />
          </TouchableOpacity>
        </View>
      )}
      {isPlaying && <StopWhenOutOfView target={target} onStop={onStop} />}
    </View>
  );
};
