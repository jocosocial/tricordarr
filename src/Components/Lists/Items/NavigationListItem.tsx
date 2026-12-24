import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {ForumNewBadge} from '#src/Components/Badges/ForumNewBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';

interface NavigationListItemBaseProps {
  title: string;
  description: string;
  /** Drawn at the start of the row. */
  icon?: string;
  right?: () => ReactNode;
  unreadCount?: number;
  unreadUnit?: string;
  bold?: boolean;
}

/**
 * Require one of `navPath` or `onPress`.
 */
type NavigationListItemProps = NavigationListItemBaseProps &
  ({navPath: string; onPress?: () => void} | {navPath?: string; onPress: () => void});

/**
 * List row that either opens a path (`AppPaths`) or runs a custom press handler.
 * At least one of `navPath` or `onPress` is required. Inside a `RowGroup` the row ends in a chevron, after any
 * badge or custom `right`, to show that it opens a screen.
 */
export const NavigationListItem = ({
  title,
  description,
  icon,
  navPath,
  right,
  unreadCount,
  unreadUnit,
  bold,
  onPress,
}: NavigationListItemProps) => {
  const openPath = useOpenPath();
  const inGroup = useInsideRowGroup();
  const {commonStyles} = useStyles();
  const isBold = bold ?? !!unreadCount;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...(isBold ? commonStyles.bold : undefined),
        },
        right: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.gapSmall,
          alignSelf: 'center',
        },
        // Room before the icon. Without one the row's own content padding is enough.
        iconItem: {...commonStyles.paddingHorizontalSmall},
        icon: {...commonStyles.paddingTopSmall},
      }),
    [commonStyles, isBold],
  );

  const getRight = () => {
    const content = right ? right() : <ForumNewBadge unreadCount={unreadCount} unit={unreadUnit} />;
    if (!inGroup) {
      return content;
    }
    return (
      <View style={styles.right}>
        {content}
        <AppIcon icon={AppIcons.chevronRight} />
      </View>
    );
  };

  const getLeft = () => (icon ? <AppIcon icon={icon} style={styles.icon} /> : undefined);

  /**
   * Invoke `onPress` when provided; otherwise open `navPath`.
   */
  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (navPath) {
      openPath(navPath);
    }
  };

  return (
    <ListItem
      title={title}
      titleStyle={styles.title}
      description={description}
      onPress={handlePress}
      {...(icon ? {style: styles.iconItem, left: getLeft} : {})}
      right={right || unreadCount || inGroup ? getRight : undefined}
    />
  );
};
