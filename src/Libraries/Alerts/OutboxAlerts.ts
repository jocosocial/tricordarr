import {Alert} from 'react-native';

import {isIOS} from '#src/Libraries/Platform/Detection';

/** What the user chose to do with content the server could not be reached for. */
export type OfflineSubmitChoice = 'queue' | 'draft' | 'edit';

/**
 * Asks what to do with content that could not be sent. `attempted` says a request went out and got no
 * answer, so the content may already be on the server: the only safe ways on are to queue it (the retry is
 * recognised by the server) or to keep editing, and drafting is not offered. Resolves 'edit' when the
 * alert is dismissed.
 * @param noun What is being sent, e.g. 'event'.
 */
export const alertOfflineSubmit = (noun: string, attempted: boolean): Promise<OfflineSubmitChoice> =>
  new Promise(resolve => {
    if (attempted) {
      Alert.alert(
        'No Answer From Twitarr',
        `The server did not answer, so your ${noun} may or may not have been created. Queue it and it will be finished when the server can be reached, without creating it twice.`,
        [
          {text: 'Keep Editing', style: 'cancel', onPress: () => resolve('edit')},
          {text: 'Queue to Send', onPress: () => resolve('queue')},
        ],
        {cancelable: true, onDismiss: () => resolve('edit')},
      );
      return;
    }
    const keepEditing = {text: 'Keep Editing', style: 'cancel' as const, onPress: () => resolve('edit')};
    const draft = {text: 'Save as Draft', onPress: () => resolve('draft')};
    const queue = {text: 'Queue to Send', onPress: () => resolve('queue')};
    Alert.alert(
      "Can't Reach Twitarr",
      `Your ${noun} has NOT been created. Queue it to send automatically when the server can be reached, save it as a draft to send yourself later, or keep editing.`,
      // iOS stacks three buttons in the order given, with the cancel button last. Android places them by
      // position (neutral, negative, positive), so the same reading order needs the reverse.
      isIOS ? [queue, draft, keepEditing] : [keepEditing, draft, queue],
      {cancelable: true, onDismiss: () => resolve('edit')},
    );
  });

/**
 * Confirms turning pending content off while something is still waiting, since that discards it.
 * @param count How many items would be discarded.
 */
export const alertDisablePendingContent = (count: number, onConfirm: () => void): void => {
  Alert.alert(
    'Turn Off and Discard',
    `Turning this off discards ${count === 1 ? 'the 1 item' : `the ${count} items`} waiting to be sent. They have not been sent and cannot be recovered. Drafts are kept.`,
    [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Turn Off', style: 'destructive', onPress: onConfirm},
    ],
  );
};

/**
 * Confirms discarding the unsent reply saved for a forum thread or chat.
 * @param title The thread or chat the draft belongs to.
 */
export const alertDiscardComposerDraft = (title: string, onDiscard: () => void): void => {
  Alert.alert('Discard', `Discard your unsent draft in '${title}'? It cannot be recovered.`, [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Discard', style: 'destructive', onPress: onDiscard},
  ]);
};

/**
 * Confirms discarding content that was never sent. `mayExist` adds that an earlier send got no answer, so
 * discarding here does not remove anything the server already has.
 */
export const alertDiscardOutboxItem = (title: string, mayExist: boolean, onDiscard: () => void): void => {
  Alert.alert(
    'Discard',
    mayExist
      ? `Discard '${title}'? An earlier send got no answer, so it may already exist on the server. Discarding only removes it from this device.`
      : `Discard '${title}'? It has not been sent and cannot be recovered.`,
    [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Discard', style: 'destructive', onPress: onDiscard},
    ],
  );
};
