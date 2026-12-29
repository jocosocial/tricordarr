import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {ForumNewBadge} from '#src/Components/Badges/ForumNewBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {useListPaneTitles} from '#src/Context/Contexts/ListPaneTitlesContext';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {usePane} from '#src/Navigation/Split/Panes';
import {useIsOpenPath} from '#src/Navigation/Split/useIsOpenPath';

interface NavigationListItemBaseProps {
  title: string;
  description?: string;
  /** Drawn at the start of the row. */
  icon?: string;
  right?: () => ReactNode;
  unreadCount?: number;
  unreadUnit?: string;
  bold?: boolean;
  /** Shows all of a long title instead of its first line, for a row that says what the screen is about. */
  wrapTitle?: boolean;
  /** Fades the row and ignores taps, for a screen that isn't available right now. */
  disabled?: boolean;
  onLongPress?: () => void;
  testID?: string;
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
 *
 * In the list pane of a split view, a row with a `navPath` is highlighted while the screen it opens is first in the
 * detail pane, and under `ListPaneTitlesContext` it leaves out its description.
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
  wrapTitle = false,
  disabled = false,
  onPress,
  onLongPress,
  testID,
}: NavigationListItemProps) => {
  const openPath = useOpenPath();
  const inGroup = useInsideRowGroup();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const isBold = bold ?? !!unreadCount;
  const isOpen = useIsOpenPath(navPath);
  const pane = usePane();
  const titlesOnly = useListPaneTitles() && pane === 'list';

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
        // The icon needs room before it. Without one the row's own content padding is enough.
        item: {
          ...(icon ? commonStyles.paddingHorizontalSmall : commonStyles.paddingRightSmall),
          ...(disabled ? commonStyles.disabled : undefined),
          ...(isOpen ? {backgroundColor: theme.colors.secondaryContainer} : undefined),
        },
        icon: {...commonStyles.paddingTopSmall},
      }),
    [commonStyles, disabled, icon, isBold, isOpen, theme.colors.secondaryContainer],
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
      description={titlesOnly ? undefined : description}
      onPress={handlePress}
      onLongPress={onLongPress}
      testID={testID}
      accessibilityState={{selected: isOpen}}
      disabled={disabled}
      style={styles.item}
      {...(wrapTitle ? {titleNumberOfLines: 0} : {})}
      {...(icon ? {left: getLeft} : {})}
      right={right || unreadCount || inGroup ? getRight : undefined}
    />
  );
};
