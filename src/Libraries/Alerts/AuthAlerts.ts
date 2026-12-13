import {Alert} from 'react-native';

/**
 * Native Alert confirm for logout. Unlike the previous Modal, this dismisses
 * as soon as the user taps Log Out, so the screen behind is immediately
 * visible. Callers must freeze UI (onLogoutStart) before teardown and delay
 * navigation (onLoggedOut) until after performSignOut. See ConfirmLogoutOptions.
 */
export const alertLogout = (allDevices: boolean, onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert('Log Out', allDevices ? 'Confirm log out all of your devices?' : 'Confirm log out this device?', [
    {text: 'Close', style: 'cancel', onPress: onCancel},
    {text: 'Log Out', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * Confirms permanently deleting a saved session.
 */
export const alertDeleteSession = (onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert('Delete Session', 'Are you sure you want to delete this session? This action cannot be undone.', [
    {text: 'Close', style: 'cancel', onPress: onCancel},
    {text: 'Delete', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * Confirms signing an account out of this device. Other accounts and the account's row stay.
 */
export const alertSignOutAccount = (label: string, onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert('Sign Out', `Sign ${label} out of this device? You can sign back in later.`, [
    {text: 'Close', style: 'cancel', onPress: onCancel},
    {text: 'Sign Out', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * Confirms removing an account and its local data (token, preferences, cached content) from this device.
 */
export const alertRemoveAccount = (label: string, onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert(
    'Remove Account',
    `Remove ${label} from this device? Its saved login, settings and cached content are deleted. This does not delete the account on the server.`,
    [
      {text: 'Close', style: 'cancel', onPress: onCancel},
      {text: 'Remove', style: 'destructive', onPress: onConfirm},
    ],
  );
};

/**
 * Confirms removing an anonymous session and its cached content from this device.
 */
export const alertRemoveAnonymousSession = (label: string, onConfirm: () => void, onCancel?: () => void): void => {
  Alert.alert('Remove', `Remove ${label} from this device? Its cached content is deleted.`, [
    {text: 'Close', style: 'cancel', onPress: onCancel},
    {text: 'Remove', style: 'destructive', onPress: onConfirm},
  ]);
};

/**
 * What to do with an alt account that was just created.
 */
export type AltAccountChoice = 'switch' | 'add' | 'later';

/**
 * Asks what to do with an alt account that was just created on the server: add it to this device
 * and switch to it, add it and stay on the current account, or leave it for later. Resolves
 * 'later' when the alert is dismissed without a choice.
 */
export const alertAltAccountCreated = (username: string): Promise<AltAccountChoice> =>
  new Promise(resolve => {
    Alert.alert(
      'Alt Account Created',
      `${username} was created. Add it to this device so you can switch to it without logging in again?`,
      [
        {text: 'Add & Switch', onPress: () => resolve('switch')},
        {text: 'Add', onPress: () => resolve('add')},
        {text: 'Not Now', style: 'cancel', onPress: () => resolve('later')},
      ],
      {cancelable: true, onDismiss: () => resolve('later')},
    );
  });

/**
 * Explains that an alt account was created but this device is at its account limit, so it was not
 * added.
 */
export const alertAltAccountDeviceFull = (username: string, limitMessage: string): void => {
  Alert.alert('Alt Account Created', `${username} was created, but it was not added to this device. ${limitMessage}`);
};

/**
 * Tells the user an alt account was created but could not be logged in to here, and offers the
 * login form for it.
 */
export const alertAltAccountLoginFailed = (username: string, onLogin: () => void): void => {
  Alert.alert(
    'Alt Account Created',
    `${username} was created, but logging in to it failed. You can log in to it now.`,
    [
      {text: 'Not Now', style: 'cancel'},
      {text: 'Log In', onPress: onLogin},
    ],
  );
};
