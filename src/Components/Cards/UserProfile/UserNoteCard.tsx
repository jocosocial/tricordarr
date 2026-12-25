import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {RowGroup, useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserNoteCardProps {
  user: ProfilePublicData;
  onPress?: () => void;
  onLongPress?: () => void;
}

/** The viewer's private note about the user. Yellow, so it is never mistaken for something the user wrote. */
export const UserNoteCard = ({user, onPress, onLongPress}: UserNoteCardProps) => {
  const {commonStyles} = useStyles();
  const rowStyle = useGroupRowStyle();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {...rowStyle, ...commonStyles.noteContainer},
        text: {...commonStyles.onNoteContainer, ...commonStyles.italics},
      }),
    [commonStyles, rowStyle],
  );

  return (
    <RowGroup title={'Private Note'}>
      <TouchableRipple style={styles.row} onPress={onPress} onLongPress={onLongPress}>
        <Text selectable={true} style={styles.text}>
          {user.note}
        </Text>
      </TouchableRipple>
    </RowGroup>
  );
};
