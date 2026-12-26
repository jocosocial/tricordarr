import React from 'react';
import {StyleSheet, TouchableOpacity, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PhotostreamImageData} from '#src/Structs/ControllerStructs';

interface PhotostreamImageBodyViewProps {
  image: PhotostreamImageData;
}

/**
 * What sits under a photo: the event it was taken at. The place is in the header row. Renders nothing for a photo
 * with no event.
 */
export const PhotostreamImageBodyView = (props: PhotostreamImageBodyViewProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();

  const onEventPress = () => {
    if (props.image.event) {
      openPath(AppPaths.event(props.image.event.eventID));
    }
  };

  const styles = StyleSheet.create({
    viewContainer: {
      ...commonStyles.paddingVerticalSmall,
      ...commonStyles.paddingHorizontalSmall,
    },
    rowContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    icon: {
      ...commonStyles.marginRightSmall,
    },
    text: {
      ...commonStyles.flexShrink,
      minWidth: 0,
    },
  });

  if (!props.image.event) {
    return null;
  }

  return (
    <View style={styles.viewContainer}>
      {props.image.event && (
        <TouchableOpacity onPress={onEventPress}>
          <View style={styles.rowContainer}>
            <AppIcon icon={AppIcons.events} style={styles.icon} />
            <Text variant={'bodyMedium'} style={styles.text}>
              {props.image.event.title}
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};
