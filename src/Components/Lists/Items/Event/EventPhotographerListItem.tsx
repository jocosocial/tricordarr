import React from 'react';
import {type StyleProp, View, type ViewStyle} from 'react-native';

import {UserChip} from '#src/Components/Chips/UserChip';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface EventPhotographerListItemProps {
  iconStyle?: StyleProp<ViewStyle>;
  itemStyle?: ViewStyle;
  photographers: UserHeader[];
}

export const EventPhotographerListItem = (props: EventPhotographerListItemProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();

  const getDescription = () => {
    return (
      <View style={commonStyles.chipContainer}>
        {props.photographers.map(photographer => {
          return (
            <UserChip
              key={photographer.userID}
              userHeader={photographer}
              onPress={() => {
                openPath(AppPaths.userProfile(photographer.userID));
              }}
            />
          );
        })}
      </View>
    );
  };

  return (
    <DataFieldListItem
      itemStyle={props.itemStyle}
      icon={AppIcons.shutternaut}
      title={'Photographers'}
      description={getDescription}
    />
  );
};
