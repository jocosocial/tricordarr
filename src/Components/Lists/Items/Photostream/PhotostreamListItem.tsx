import React, {memo} from 'react';
import {View} from 'react-native';

import {APIImage} from '#src/Components/Images/APIImage';
import {PhotostreamImageBodyView} from '#src/Components/Views/Photostream/PhotostreamImageBodyView';
import {PhotostreamImageHeaderView} from '#src/Components/Views/Photostream/PhotostreamImageHeaderView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {PhotostreamImageData} from '#src/Structs/ControllerStructs';

interface PhotostreamListItemProps {
  item: PhotostreamImageData;
  hideMenuButton?: boolean;
}

const PhotostreamListItemInternal = ({item, hideMenuButton}: PhotostreamListItemProps) => {
  const {layout} = useStyles();
  return (
    <View>
      <PhotostreamImageHeaderView image={item} hideMenuButton={hideMenuButton} />
      <View>
        <APIImage mode={'scaledimage'} path={item.image} maxWidth={layout.imageMaxWidth} />
      </View>
      <PhotostreamImageBodyView image={item} />
    </View>
  );
};

export const PhotostreamListItem = memo(PhotostreamListItemInternal);
