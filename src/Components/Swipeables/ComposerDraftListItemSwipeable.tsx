import React, {type PropsWithChildren, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {alertDiscardComposerDraft} from '#src/Libraries/Alerts/OutboxAlerts';

interface ComposerDraftListItemSwipeableProps extends PropsWithChildren {
  /** The thread or chat the draft belongs to, named in the confirmation. */
  title: string;
  /** Discards the draft. Called after the user confirms. */
  onDiscard: () => void;
}

/**
 * The swipe action of a reply draft: Discard, on the same side as on an unsent event. Sending and editing
 * a reply happen in its thread or chat, which a tap on the row opens.
 */
export const ComposerDraftListItemSwipeable = ({title, onDiscard, children}: ComposerDraftListItemSwipeableProps) => {
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        discard: {backgroundColor: theme.colors.twitarrNegativeButton},
        discardText: {color: theme.colors.onTwitarrNegativeButton},
      }),
    [theme],
  );

  /**
   * Asks before discarding. The swipeable closes first: confirming removes the row, and a close after that
   * would act on a torn-down view.
   */
  const handleDiscard = useCallback(
    (swipeable: SwipeableMethods) => {
      swipeable.close();
      alertDiscardComposerDraft(title, onDiscard);
    },
    [title, onDiscard],
  );

  const renderLeftPanel = useCallback(
    (
      progressAnimatedValue: SharedValue<number>,
      dragAnimatedValue: SharedValue<number>,
      swipeable: SwipeableMethods,
    ) => (
      <SwipeableButton
        testID={'draftDiscard-button'}
        text={'Discard'}
        iconName={AppIcons.delete}
        style={styles.discard}
        textStyle={styles.discardText}
        iconColor={theme.colors.onTwitarrNegativeButton}
        onPress={() => handleDiscard(swipeable)}
      />
    ),
    [styles, theme, handleDiscard],
  );

  return <BaseSwipeable renderLeftPanel={renderLeftPanel}>{children}</BaseSwipeable>;
};
