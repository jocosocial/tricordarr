import React from 'react';
import {StyleSheet} from 'react-native';

import {AppChip} from '#src/Components/Chips/AppChip';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface PerformerChipProps {
  performerHeader: PerformerHeaderData;
  onPress?: () => void;
  disabled?: boolean;
}

export const PerformerChip = (props: PerformerChipProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const styles = StyleSheet.create({
    chip: {
      ...commonStyles.marginRightSmall,
      ...commonStyles.marginBottomSmall,
    },
  });

  const getAvatar = () => {
    if (props.performerHeader.photo) {
      return <AvatarImage imageName={props.performerHeader.photo} />;
    }
  };

  return (
    <AppChip style={styles.chip} icon={getAvatar} disabled={props.disabled} onPress={props.onPress}>
      {props.performerHeader.isOfficialPerformer && (
        <>
          <AppIcon size={styleDefaults.iconSizeSmall} icon={AppIcons.official} />
          &nbsp;
        </>
      )}
      {props.performerHeader.name}
    </AppChip>
  );
};
