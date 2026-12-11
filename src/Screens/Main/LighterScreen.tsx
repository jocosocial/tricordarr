import {useNavigation} from '@react-navigation/native';
import {useVideoPlayer, VideoView} from 'expo-video';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

// iOS Simulator cannot play h265 content, only h264 and other formats.
// So I re-encoded Chall's file to function in both. It's significantly larger,
// not sure that's a great idea. H265=465K, H264=2.3M.
// It should work just fine on real devices.
// @ts-ignore
import LighterVideo from '#assets/RockBalladMode_h264.mp4';

/**
 * Full-screen, looping, controls-free playback of the bundled lighter video.
 * The root stack has no header, so a close button overlays the top-leading corner.
 */
export const LighterScreen = () => {
  const {commonStyles} = useStyles();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        closeButton: {
          position: 'absolute',
          top: insets.top,
          left: insets.left + 8,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
        },
      }),
    [insets.top, insets.left],
  );
  const player = useVideoPlayer(LighterVideo, p => {
    p.loop = true;
    p.play();
  });

  return (
    <View style={commonStyles.flex}>
      <VideoView player={player} style={commonStyles.backgroundVideo} nativeControls={false} contentFit={'cover'} />
      <IconButton
        testID={'lighter-close-button'}
        accessibilityLabel={'Close'}
        icon={AppIcons.close}
        iconColor={'white'}
        style={styles.closeButton}
        onPress={() => navigation.goBack()}
      />
    </View>
  );
};
