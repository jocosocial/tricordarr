import React, {memo, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {APIImage} from '#src/Components/Images/APIImage';
import {PhotostreamImageBodyView} from '#src/Components/Views/Photostream/PhotostreamImageBodyView';
import {PhotostreamImageHeaderView} from '#src/Components/Views/Photostream/PhotostreamImageHeaderView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {PhotostreamImageData} from '#src/Structs/ControllerStructs';

interface PhotostreamCardProps {
  item: PhotostreamImageData;
}

/**
 * One photo of the stream as an outlined card: the author row, then the photo in a square frame as wide as the card,
 * then the event if there is one. The app crops uploads to squares but the server does not enforce it, so any photo
 * is cropped to fill the frame; tapping it opens the whole photo in the lightbox. The frame is square before the
 * photo loads, so nothing moves when it does.
 */
const PhotostreamCardInternal = ({item}: PhotostreamCardProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          ...commonStyles.roundedBorderCard,
          ...commonStyles.overflowHidden,
          borderWidth: 1,
          borderColor: theme.colors.outline,
          backgroundColor: theme.colors.surface,
        },
        photoFrame: {
          width: '100%',
          aspectRatio: 1,
        },
      }),
    [commonStyles, theme.colors.outline, theme.colors.surface],
  );

  return (
    <View style={styles.card}>
      <PhotostreamImageHeaderView image={item} />
      <View style={styles.photoFrame}>
        <APIImage mode={'framedimage'} fit={'cover'} path={item.image} />
      </View>
      <PhotostreamImageBodyView image={item} />
    </View>
  );
};

export const PhotostreamCard = memo(PhotostreamCardInternal);
