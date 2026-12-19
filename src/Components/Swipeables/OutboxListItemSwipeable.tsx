import React, {type PropsWithChildren, useCallback, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';
import {v4 as uuidv4} from 'uuid';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOutboxSessionID} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDiscardOutboxItem} from '#src/Libraries/Alerts/OutboxAlerts';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';

interface OutboxListItemSwipeableProps extends PropsWithChildren {
  item: OutboxItem;
}

/**
 * Whether an outbox item can be reopened in its form: not while it is being sent, and not while an earlier
 * send may already have reached the server.
 */
export const canEditOutboxItem = (item: OutboxItem) => item.state !== 'sending' && !item.outcomeUnknown;

/**
 * The swipe actions of an unsent item: send it or change it on one side, throw it away on the other.
 */
export const OutboxListItemSwipeable = ({item, children}: OutboxListItemSwipeableProps) => {
  const {theme} = useAppTheme();
  const sessionID = useOutboxSessionID();
  const openPath = useOpenPath();
  const kind = getOutboxKind(item);
  const sending = item.state === 'sending';
  const editable = canEditOutboxItem(item);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // level1/3 rather than adjacent levels, which read as the same color side by side.
        send: {backgroundColor: theme.colors.elevation.level1},
        edit: {backgroundColor: theme.colors.elevation.level3},
        discard: {backgroundColor: theme.colors.twitarrNegativeButton},
        discardText: {color: theme.colors.onTwitarrNegativeButton},
      }),
    [theme],
  );

  /**
   * Queues the item for sending now. After a conflict the server will never return content for the old
   * key again, so the send gets a new one.
   */
  const handleSend = useCallback(
    (swipeable: SwipeableMethods) => {
      swipeable.close();
      if (sessionID) {
        const newKey = item.lastError?.kind === 'conflict' ? uuidv4() : undefined;
        void OutboxStore.requestSend(sessionID, item.id, newKey);
      }
    },
    [sessionID, item.id, item.lastError?.kind],
  );

  /**
   * Opens the item's form, then closes the swipeable. Navigating first so the screen push isn't competing
   * with the close animation.
   */
  const handleEdit = useCallback(
    (swipeable: SwipeableMethods) => {
      openPath(kind.getEditPath(item));
      swipeable.close();
    },
    [openPath, kind, item],
  );

  /**
   * Asks before discarding. The swipeable closes first: confirming removes the row, and a close after that
   * would act on a torn-down view.
   */
  const handleDiscard = useCallback(
    (swipeable: SwipeableMethods) => {
      swipeable.close();
      alertDiscardOutboxItem(kind.getTitle(item), item.outcomeUnknown, () => {
        if (sessionID) {
          void OutboxStore.remove(sessionID, item.id);
        }
      });
    },
    [sessionID, kind, item],
  );

  const renderRightPanel = useCallback(
    (
      progressAnimatedValue: SharedValue<number>,
      dragAnimatedValue: SharedValue<number>,
      swipeable: SwipeableMethods,
    ) => (
      <>
        <SwipeableButton
          testID={'outboxSend-button'}
          text={'Send Now'}
          iconName={AppIcons.submit}
          style={styles.send}
          disabled={sending}
          onPress={() => handleSend(swipeable)}
        />
        <SwipeableButton
          testID={'outboxEdit-button'}
          text={'Edit'}
          iconName={AppIcons.edit}
          style={styles.edit}
          disabled={!editable}
          onPress={() => handleEdit(swipeable)}
        />
      </>
    ),
    [styles, sending, editable, handleSend, handleEdit],
  );

  /**
   * Discard, on the opposite side from Send Now and Edit so the destructive action never shares a swipe
   * direction with them.
   */
  const renderLeftPanel = useCallback(
    (
      progressAnimatedValue: SharedValue<number>,
      dragAnimatedValue: SharedValue<number>,
      swipeable: SwipeableMethods,
    ) => (
      <SwipeableButton
        testID={'outboxDiscard-button'}
        text={'Discard'}
        iconName={AppIcons.delete}
        style={styles.discard}
        textStyle={styles.discardText}
        iconColor={theme.colors.onTwitarrNegativeButton}
        disabled={sending}
        onPress={() => handleDiscard(swipeable)}
      />
    ),
    [styles, theme, sending, handleDiscard],
  );

  return (
    <BaseSwipeable key={item.id} renderLeftPanel={renderLeftPanel} renderRightPanel={renderRightPanel}>
      {children}
    </BaseSwipeable>
  );
};
