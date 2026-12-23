import React from 'react';
import {StyleSheet, type TextStyle, View, type ViewStyle} from 'react-native';

import {UserChip} from '#src/Components/Chips/UserChip';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserChipsListItemProps {
  users?: UserHeader[];
  title?: string;
  titleStyle?: TextStyle;
  itemStyle?: ViewStyle;
  icon?: string;
  onPress?: () => void;
}

export const UserChipsListItem = ({
  titleStyle,
  itemStyle,
  users = [],
  title = 'Users',
  icon = AppIcons.group,
  onPress,
}: UserChipsListItemProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();
  const inGroup = useInsideRowGroup();

  const styles = StyleSheet.create({
    title: {
      ...commonStyles.fontSizeLabel,
      ...titleStyle,
    },
    icon: {
      ...commonStyles.paddingTopSmall,
    },
    chevron: {
      alignSelf: 'center',
    },
    item: {
      ...commonStyles.paddingHorizontal,
      ...itemStyle,
    },
  });

  const getIcon = () => <AppIcon icon={icon} style={styles.icon} />;

  const getChevron = () => <AppIcon icon={AppIcons.chevronRight} style={styles.chevron} />;

  const userChips = () => (
    <View style={commonStyles.chipContainer}>
      {users.flatMap((user: UserHeader) => (
        <UserChip key={user.userID} userHeader={user} onPress={() => openPath(AppPaths.userProfile(user.userID))} />
      ))}
    </View>
  );

  return (
    <BaseListItem
      onPress={onPress}
      title={title}
      titleStyle={styles.title}
      style={styles.item}
      description={userChips}
      left={() => getIcon()}
      right={onPress && inGroup ? getChevron : undefined}
    />
  );
};
