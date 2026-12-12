import React, {useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Card} from 'react-native-paper';

import {APIImage} from '#src/Components/Images/APIImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getImageCardAspectRatio, type ImageSize} from '#src/Libraries/ImageLayout';

interface ScaledImageCardProps {
  /** Server path of the image. Tapping it opens the lightbox. */
  path: string;
}

/**
 * A card that shows one image edge to edge, at the image's own proportions as far as the shared limits
 * allow; an image beyond them is cropped to fill the card. It starts at the standard post image ratio and
 * settles once the image has loaded.
 */
export const ScaledImageCard = ({path}: ScaledImageCardProps) => {
  const {commonStyles} = useStyles();
  const [imageSize, setImageSize] = useState<ImageSize>();
  const aspectRatio = getImageCardAspectRatio(imageSize);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          ...commonStyles.overflowHidden,
        },
        // Paper's card body sizes itself to its content, so the frame the image fills carries the ratio.
        frame: {
          ...commonStyles.fullWidth,
          aspectRatio,
        },
      }),
    [commonStyles, aspectRatio],
  );

  return (
    <Card style={styles.card}>
      <View style={styles.frame}>
        <APIImage path={path} mode={'framedimage'} fit={'cover'} onImageSize={setImageSize} />
      </View>
    </Card>
  );
};
