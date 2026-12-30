import React, {type PropsWithChildren, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

export interface ManagedRowAction {
  text: string;
  iconName: string;
  testID: string;
  onPress: () => void;
  /** Blocks the button, such as while any row of the list has a write in flight. */
  disabled?: boolean;
  /** Shows a spinner. Only for the row whose own write is in flight. */
  pending?: boolean;
}

interface ManagedRowSwipeableProps extends PropsWithChildren {
  /** Takes the row out of the list it is in, such as Remove, Leave, Demote or Unlink. */
  removeAction?: ManagedRowAction;
  /** Opens something about the row. Give it to every row of a list or to none, since it decides where removing goes. */
  openAction?: ManagedRowAction;
}

/**
 * Swipe actions for a row of people that the viewer manages. Removing is on the right, unless the list also opens
 * something: then opening has the right and removing the left, on every row of that list. A row with no actions doesn't
 * swipe. Give it the row's ID as its `key`.
 */
export const ManagedRowSwipeable = ({removeAction, openAction, children}: ManagedRowSwipeableProps) => {
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        remove: {backgroundColor: theme.colors.twitarrNegativeButton},
        removeText: {color: theme.colors.onTwitarrNegativeButton},
        open: {backgroundColor: theme.colors.elevation.level3},
      }),
    [theme],
  );

  // Closes first: removing asks for confirmation over the row, and then may take the row away.
  const renderRemovePanel = (
    _progress: SharedValue<number>,
    _translation: SharedValue<number>,
    swipeable: SwipeableMethods,
  ) =>
    removeAction && (
      <SwipeableButton
        testID={removeAction.testID}
        text={removeAction.text}
        iconName={removeAction.iconName}
        style={styles.remove}
        textStyle={styles.removeText}
        iconColor={theme.colors.onTwitarrNegativeButton}
        onPress={() => {
          swipeable.close();
          removeAction.onPress();
        }}
        refreshing={removeAction.pending}
        disabled={removeAction.disabled || removeAction.pending}
      />
    );

  // Opens first, so the push isn't competing with the row's own close animation.
  const renderOpenPanel = (
    _progress: SharedValue<number>,
    _translation: SharedValue<number>,
    swipeable: SwipeableMethods,
  ) =>
    openAction && (
      <SwipeableButton
        testID={openAction.testID}
        text={openAction.text}
        iconName={openAction.iconName}
        style={styles.open}
        onPress={() => {
          openAction.onPress();
          swipeable.close();
        }}
        refreshing={openAction.pending}
        disabled={openAction.disabled || openAction.pending}
      />
    );

  const removePanel = removeAction ? renderRemovePanel : undefined;
  const openPanel = openAction ? renderOpenPanel : undefined;

  return (
    <BaseSwipeable
      enabled={!!removeAction || !!openAction}
      renderLeftPanel={openAction ? removePanel : undefined}
      renderRightPanel={openAction ? openPanel : removePanel}>
      {children}
    </BaseSwipeable>
  );
};
