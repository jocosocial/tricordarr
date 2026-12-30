import {Alert} from 'react-native';

/**
 * Confirms permanently deleting a performer profile from all events.
 */
export const alertDeleteProfile = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Delete Profile',
    'Deleting your performer profile deletes it for all events. There is no recovery. Confirm?',
    [
      {text: 'Close', style: 'cancel', onPress: onCancel},
      {text: 'Delete', style: 'destructive', onPress: onConfirm},
    ],
  );
};

/**
 * Confirms unlinking a performer from one event (TwitarrTeam).
 */
export const alertUnlinkPerformer = (performerName: string, onConfirm: () => void): void => {
  Alert.alert('Unlink Performer', `Unlink ${performerName} from this event?`, [
    {text: 'Close', style: 'cancel'},
    {text: 'Unlink', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * Confirms deleting any performer (TwitarrTeam).
 */
export const alertDeletePerformer = (performerName: string, onConfirm: () => void): void => {
  Alert.alert(
    'Delete Performer',
    `Delete ${performerName}? This also removes them from all of their events. There is no recovery.`,
    [
      {text: 'Close', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: onConfirm},
    ],
  );
};
