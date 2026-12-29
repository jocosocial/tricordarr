import React, {memo, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {APIImage} from '#src/Components/Images/APIImage';
import {PhotostreamImageBodyView} from '#src/Components/Views/Photostream/PhotostreamImageBodyView';
import {PhotostreamImageHeaderView} from '#src/Components/Views/Photostream/PhotostreamImageHeaderView';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {PhotostreamImageData} from '#src/Structs/ControllerStructs';

interface PhotostreamCardProps {
  item: PhotostreamImageData;
}

/**
 * One photo of the stream: the author row, then the photo in a square frame, then the event if there is one. On a
 * compact layout the photo runs from edge to edge, with no outline or rounded corners. Otherwise it is an outlined
 * card. Photos are square and must never be shown cropped. The server does not enforce the shape, so one that isn't
 * square is fitted whole inside the frame. The frame is square before the photo loads, so nothing moves when it does.
 */
const PhotostreamCardInternal = ({item}: PhotostreamCardProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {isCompact} = useFormFactor();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: isCompact
          ? {}
          : {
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
    [commonStyles, isCompact, theme.colors.outline, theme.colors.surface],
  );

  return (
    <View style={styles.card}>
      <PhotostreamImageHeaderView image={item} />
      <View style={styles.photoFrame}>
        <APIImage mode={'framedimage'} path={item.image} squareCorners={isCompact} />
      </View>
      <PhotostreamImageBodyView image={item} />
    </View>
  );
};

export const PhotostreamCard = memo(PhotostreamCardInternal);
