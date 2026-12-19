import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {ForumNewBadge} from '#src/Components/Badges/ForumNewBadge';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';

interface NavigationListItemBaseProps {
  title: string;
  description: string;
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
 * At least one of `navPath` or `onPress` is required.
 */
export const NavigationListItem = ({
  title,
  description,
  navPath,
  right,
  unreadCount,
  unreadUnit,
  bold,
  onPress,
}: NavigationListItemProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const isBold = bold ?? !!unreadCount;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...(isBold ? commonStyles.bold : undefined),
        },
      }),
    [commonStyles, isBold],
  );

  const getRight = () => {
    if (right) {
      return right();
    }
    return <ForumNewBadge unreadCount={unreadCount} unit={unreadUnit} />;
  };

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
      right={right || unreadCount ? getRight : undefined}
    />
  );
};
