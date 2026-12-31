import React, {useMemo} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {ImageMetadataView} from '#src/Components/Views/Image/ImageMetadataView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import type {AppImageMetaData} from '#src/Types/AppImageMetaData';

interface FooterProps {
  fileName: string;
  image?: AppImageMetaData;
  /** Set to offer play and pause for the image on screen. */
  animation?: {isPlaying: boolean; onToggle: () => void};
  onLayout?: (event: LayoutChangeEvent) => void;
}

/**
 * Lightbox footer. Always shows the filename. When Info is toggled, also shows
 * ImageMetadataView in the same animated slot Bluesky used for alt text.
 * The footer's own background shades everything down to the screen edge, including the bottom safe-area inset.
 * Absolutely positioned so ImageMetadataView's `flex: 1` sizes to content
 * instead of collapsing inside the chrome column.
 */
export const Footer = ({fileName, image, animation, onLayout}: FooterProps) => {
  const {commonStyles} = useStyles();
  const insets = useSafeAreaInsets();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'box-none',
          paddingBottom: insets.bottom + 8,
          // Shades the whole footer, down to the screen edge and under the safe-area inset. Its children must not
          // add their own shading or the overlap would be darker.
          ...commonStyles.imageViewerBackgroundAlpha,
        },
        filenameWrap: {
          ...commonStyles.alignItemsCenter,
          ...commonStyles.paddingHorizontal,
          ...commonStyles.paddingVerticalSmall,
        },
        animationRow: {
          ...commonStyles.alignItemsCenter,
        },
        animationButton: {
          borderWidth: 1,
          borderColor: theme.colors.onImageViewer,
        },
        filenameText: {
          ...commonStyles.onImageViewer,
        },
      }),
    [commonStyles, insets.bottom, theme.colors.onImageViewer],
  );

  return (
    <View style={styles.root} onLayout={onLayout}>
      {animation && (
        <View style={styles.animationRow}>
          <IconButton
            testID={animation.isPlaying ? 'lightboxAnimationPause-button' : 'lightboxAnimationPlay-button'}
            accessibilityLabel={animation.isPlaying ? 'Pause animation' : 'Play animation'}
            icon={animation.isPlaying ? AppIcons.animationPause : AppIcons.animationPlay}
            iconColor={theme.colors.onImageViewer}
            size={28}
            mode={'outlined'}
            style={styles.animationButton}
            onPress={animation.onToggle}
          />
        </View>
      )}
      <View style={styles.filenameWrap}>
        <Text selectable={true} style={styles.filenameText} variant={'bodyMedium'}>
          {fileName}
        </Text>
      </View>
      {image && <ImageMetadataView image={image} />}
    </View>
  );
};
