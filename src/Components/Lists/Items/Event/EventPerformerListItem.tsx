import React from 'react';
import {type StyleProp, View, type ViewStyle} from 'react-native';

import {PerformerChip} from '#src/Components/Chips/PerformerChip';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface EventPerformerListItemProps {
  iconStyle?: StyleProp<ViewStyle>;
  itemStyle?: ViewStyle;
  performers: PerformerHeaderData[];
}

export const EventPerformerListItem = (props: EventPerformerListItemProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();

  const getDescription = () => {
    return (
      <View style={commonStyles.chipContainer}>
        {props.performers.map((performer, index) => {
          return (
            <PerformerChip
              key={index}
              performerHeader={performer}
              onPress={() => {
                if (performer.id) {
                  openPath(AppPaths.performer(performer.id));
                }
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
      icon={AppIcons.performer}
      title={'Performers'}
      description={getDescription}
    />
  );
};
