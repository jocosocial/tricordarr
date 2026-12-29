import React, {type Dispatch, memo, type SetStateAction, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Checkbox} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SelectionActions} from '#src/Context/Reducers/SelectionReducer';
import {AppIcons} from '#src/Enums/Icons';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserListItemProps {
  onPress?: () => void;
  userHeader: UserHeader;
  disabled?: boolean;
  enableSelection?: boolean;
  setEnableSelection?: Dispatch<SetStateAction<boolean>>;
  selected?: boolean;
  /**
   * Shows a star at the end of the row. Resolved by the caller (from the favorites query) rather than
   * here, so a list queries once instead of once per row.
   */
  isFavorite?: boolean;
  /** Highlights the row while what it opened is on screen beside the list. */
  isOpen?: boolean;
}

/**
 * Presentational user row used by relation lists, search, and participant pickers.
 * Stays swipe-free and has no buttons of its own. A list whose rows have actions wraps it in a swipeable.
 */
const UserListItemInternal = ({
  userHeader,
  onPress,
  disabled = false,
  enableSelection = false,
  setEnableSelection,
  selected = false,
  isFavorite = false,
  isOpen = false,
}: UserListItemProps) => {
  const {commonStyles} = useStyles();
  const {preRegistrationMode} = usePreRegistration();
  const {theme} = useAppTheme();
  const {dispatchSelectedItems} = useSelection();
  const {fromUserHeader} = useSelectable();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          ...commonStyles.paddingHorizontalSmall,
          paddingVertical: 2,
          backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
        },
        avatar: {
          ...commonStyles.justifyCenter,
          ...(disabled ? commonStyles.disabled : {}),
        },
        titleStyle: {
          ...(disabled ? commonStyles.disabled : {}),
        },
        descriptionStyle: {
          ...(disabled ? commonStyles.disabled : {}),
        },
        checkboxContainer: {
          ...commonStyles.flexColumn,
          ...commonStyles.justifyCenter,
        },
        favoriteIcon: {
          ...commonStyles.flexColumn,
          ...commonStyles.justifyCenter,
        },
      }),
    [commonStyles, disabled, isOpen, theme],
  );

  const handleSelection = () => {
    dispatchSelectedItems({
      type: SelectionActions.select,
      item: fromUserHeader(userHeader),
    });
  };

  const getAvatar = useCallback(
    () => (
      <View style={styles.avatar}>
        <AvatarImage userHeader={userHeader} forceIdenticon={preRegistrationMode} />
      </View>
    ),
    [userHeader, styles.avatar, preRegistrationMode],
  );

  const getCheckbox = () => (
    <View style={styles.checkboxContainer}>
      <Checkbox status={selected ? 'checked' : 'unchecked'} onPress={handleSelection} />
    </View>
  );

  /** The favorite star. */
  const getRight = useCallback(
    () =>
      isFavorite ? (
        <View style={styles.favoriteIcon}>
          <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} />
        </View>
      ) : undefined,
    [isFavorite, styles.favoriteIcon, theme],
  );

  const onLongPress = () => {
    if (setEnableSelection) {
      setEnableSelection(true);
      handleSelection();
    }
  };

  return (
    <BaseListItem
      style={styles.item}
      title={userHeader.username}
      description={preRegistrationMode ? undefined : userHeader.displayName}
      titleStyle={styles.titleStyle}
      descriptionStyle={styles.descriptionStyle}
      onPress={enableSelection ? handleSelection : onPress}
      left={enableSelection ? getCheckbox : getAvatar}
      right={enableSelection ? undefined : getRight}
      disabled={disabled}
      onLongPress={setEnableSelection ? onLongPress : undefined}
    />
  );
};

export const UserListItem = memo(UserListItemInternal);
