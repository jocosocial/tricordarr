import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';
import {Text} from 'react-native-paper';
import {requestNotifications, RESULTS} from 'react-native-permissions';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {FormSection} from '#src/Components/Forms/FormSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {OobeButtonsView} from '#src/Components/Views/OobeButtonsView';
import {BatteryOptimizationSettingsView} from '#src/Components/Views/Settings/BatteryOptimizationSettingsView';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {OobeStackComponents, OobeStackParamList} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';

type Props = StackScreenProps<OobeStackParamList, typeof OobeStackComponents.oobePermissionsScreen>;

export const OobePermissionsScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {
    setHasNotificationPermission,
    notificationPermissionStatus,
    setNotificationPermissionStatus,
    microphonePermissionStatus,
    requestMicrophonePermission,
  } = usePermissions();

  const enablePermissions = async () => {
    const {status} = await requestNotifications([]);
    setHasNotificationPermission(status === RESULTS.GRANTED);
    setNotificationPermissionStatus(status);
  };

  const disableButton = notificationPermissionStatus !== RESULTS.DENIED;

  const buttonLabel = () => {
    if (notificationPermissionStatus === RESULTS.BLOCKED) {
      return 'Blocked';
    } else if (notificationPermissionStatus === RESULTS.DENIED) {
      return 'Enable';
    } else if (notificationPermissionStatus === RESULTS.GRANTED) {
      return 'Already Enabled';
    } else if (notificationPermissionStatus === RESULTS.UNAVAILABLE) {
      return 'Unavailable';
    } else {
      return 'Unknown';
    }
  };

  const onNextPress = () => {
    openPath(AppPaths.oobeFinish());
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <FormSection title={'Notifications'}>
          <Text>
            This app can send you certain push notifications (assuming fair WiFi conditions). Would you like to enable
            this? You can always change or make up your mind later.
          </Text>
          <Text>Enabling this setting will make this app consume more battery.</Text>
          <PrimaryActionButton
            testID={'oobeEnablePermissions-button'}
            buttonText={buttonLabel()}
            onPress={enablePermissions}
            disabled={disableButton}
          />
          {notificationPermissionStatus === RESULTS.GRANTED && (
            <Text>Cool! You can pick exactly which kinds of notifications you want in the app settings.</Text>
          )}
          {notificationPermissionStatus === RESULTS.BLOCKED && (
            <Text>No problem! You can always change your mind in the app settings.</Text>
          )}
          {notificationPermissionStatus === RESULTS.UNAVAILABLE && (
            <Text>
              Unavailable usually means your device does not require permission to send notifications. You can pick
              exactly which kinds of notifications you want in the app settings.
            </Text>
          )}
        </FormSection>
        <FormSection title={'Audio'}>
          <Text>
            This app can make WiFi voice calls to other users on the cruise. Would you like to enable this? You can
            always change or make up your mind later.
          </Text>
          {microphonePermissionStatus === RESULTS.BLOCKED ? (
            <Text>
              Microphone access has been blocked by your device. You'll need to enable it for this app manually in your
              device settings.
            </Text>
          ) : (
            <PrimaryActionButton
              testID={'oobeAllowMicrophone-button'}
              buttonText={microphonePermissionStatus === RESULTS.GRANTED ? 'Already Allowed' : 'Allow Microphone'}
              onPress={requestMicrophonePermission}
              disabled={microphonePermissionStatus === RESULTS.GRANTED}
            />
          )}
          {microphonePermissionStatus === RESULTS.GRANTED && (
            <Text>Cool! You can make additional changes in the app settings.</Text>
          )}
        </FormSection>
        {notificationPermissionStatus === RESULTS.GRANTED && <BatteryOptimizationSettingsView />}
      </ScrollingContentView>
      <OobeButtonsView leftOnPress={() => navigation.goBack()} rightText={'Next'} rightOnPress={onNextPress} />
    </AppView>
  );
};
