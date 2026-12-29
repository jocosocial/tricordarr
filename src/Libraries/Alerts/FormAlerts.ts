import {Alert} from 'react-native';

/**
 * Confirms leaving a form whose changes have not been saved.
 */
export const alertDiscardChanges = (onDiscard: () => void): void => {
  Alert.alert('Discard Changes?', 'What you entered has not been submitted. It cannot be recovered.', [
    {text: 'Keep Editing', style: 'cancel'},
    {text: 'Discard', style: 'destructive', onPress: onDiscard},
  ]);
};
