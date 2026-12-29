import React, {type ReactNode, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface EventPerformerActionListItemProps {
  performer: PerformerHeaderData;
  /** Shown at the end of the row, such as a button that acts on the performer. */
  action?: ReactNode;
}

/**
 * Row of a `RowGroup` for a performer that can be linked to or unlinked from an event. Tapping it opens the performer.
 * The action is beside the pressable part and not inside it, so a screen reader can reach both. Stays swipe-free; wrap it
 * in `EventPerformerListItemSwipeable` for unlink.
 */
export const EventPerformerActionListItem = ({performer, action}: EventPerformerActionListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...(action ? commonStyles.paddingRightSmall : undefined),
          // Opaque, or the swipe buttons show through it. The margin leaves the group's divider uncovered.
          backgroundColor: theme.colors.background,
          marginTop: 1,
        },
        details: {
          ...commonStyles.flex,
        },
        item: {
          ...commonStyles.paddingHorizontalSmall,
        },
        avatar: {
          ...commonStyles.justifyCenter,
        },
      }),
    [action, commonStyles, theme.colors.background],
  );

  const getAvatar = useCallback(
    () => (
      <View style={styles.avatar}>
        <AvatarImage imageName={performer.photo} icon={AppIcons.performer} />
      </View>
    ),
    [performer.photo, styles.avatar],
  );

  const performerID = performer.id;

  return (
    <View style={styles.row}>
      <View style={styles.details}>
        <BaseListItem
          style={styles.item}
          title={performer.name}
          description={performer.isOfficialPerformer ? 'Official Performer' : 'Shadow Performer'}
          onPress={performerID ? () => openPath(AppPaths.performer(performerID)) : undefined}
          left={getAvatar}
        />
      </View>
      {action}
    </View>
  );
};
