import {useNavigationState, useRoute} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import React from 'react';

import {renderRootBackButton} from '#src/Components/Buttons/HeaderButtons/DestinationRootBackButton';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  type SettingsStackParamList,
  SettingsStackScreenComponents,
} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {AboutSettingsScreen} from '#src/Screens/Settings/AboutSettingsScreen';
import {AccountManagementScreen} from '#src/Screens/Settings/Account/AccountManagementScreen';
import {AccountsSettingsScreen} from '#src/Screens/Settings/Account/AccountsSettingsScreen';
import {ChangePasswordScreen} from '#src/Screens/Settings/Account/ChangePasswordScreen';
import {ChangeUsernameScreen} from '#src/Screens/Settings/Account/ChangeUsernameScreen';
import {CreateAltAccountScreen} from '#src/Screens/Settings/Account/CreateAltAccountScreen';
import {LoginScreen} from '#src/Screens/Settings/Account/LoginScreen';
import {RecoveryKeyScreen} from '#src/Screens/Settings/Account/RecoveryKeyScreen';
import {RegisterConductScreen} from '#src/Screens/Settings/Account/RegisterConductScreen';
import {RegisterScreen} from '#src/Screens/Settings/Account/RegisterScreen';
import {SessionDetailsScreen} from '#src/Screens/Settings/Account/SessionDetailsScreen';
import {TimeSettingsScreen} from '#src/Screens/Settings/Config/TimeSettingsScreen';
import {AccountInfoSettingsScreen} from '#src/Screens/Settings/Developer/AccountInfoSettingsScreen';
import {CheckpointPreviewSettingScreen} from '#src/Screens/Settings/Developer/CheckpointPreviewSettingScreen';
import {CheckpointSettingScreen} from '#src/Screens/Settings/Developer/CheckpointSettingScreen';
import {CruiseSettingsScreen} from '#src/Screens/Settings/Developer/CruiseSettingsScreen';
import {FeatureSettingsScreen} from '#src/Screens/Settings/Developer/FeatureSettingsScreen';
import {FormGalleryScreen} from '#src/Screens/Settings/Developer/FormGalleryScreen';
import {LoadingSettingScreen} from '#src/Screens/Settings/Developer/LoadingSettingScreen';
import {OobeSettingsScreen} from '#src/Screens/Settings/Developer/OobeSettingsScreen';
import {QueryDataSettingsScreen} from '#src/Screens/Settings/Developer/QueryDataSettingsScreen';
import {QueryKeysSettingsScreen} from '#src/Screens/Settings/Developer/QueryKeysSettingsScreen';
import {QuerySettingsScreen} from '#src/Screens/Settings/Developer/QuerySettingsScreen';
import {TestErrorScreen} from '#src/Screens/Settings/Developer/TestErrorScreen';
import {TodayCardGalleryScreen} from '#src/Screens/Settings/Developer/TodayCardGalleryScreen';
import {LoggingSettingsScreen} from '#src/Screens/Settings/LoggingSettingsScreen';
import {LogViewerScreen} from '#src/Screens/Settings/LogViewerScreen';
import {BackgroundConnectionSettingsScreen} from '#src/Screens/Settings/Notifications/BackgroundConnectionSettingsScreen';
import {NotificationLogScreen} from '#src/Screens/Settings/Notifications/NotificationLogScreen';
import {NotificationPollerSettingsScreen} from '#src/Screens/Settings/Notifications/NotificationPollerSettingsScreen';
import {PushNotificationSettingsScreen} from '#src/Screens/Settings/Notifications/PushNotificationSettingsScreen';
import {SettingsScreen} from '#src/Screens/Settings/SettingsScreen';
import {SocketSettingsScreen} from '#src/Screens/Settings/SocketSettingsScreen';

/**
 * The Settings pages, a stack nested in the screen that hosts it (the Settings destination tab, or another stack it was
 * pushed onto).
 */
export const SettingsStackNavigator = () => {
  const {screenOptions} = useStyles();
  const Stack = createStackNavigator<SettingsStackParamList>();
  // At the root of the Settings destination tab there is no screen behind Settings for a back button to return to, so
  // its first page takes the destination root's Back arrow, like every other destination root (DestinationStackNavigator). Pushed
  // onto another stack, React Navigation gives it that stack's back button instead.
  const route = useRoute();
  const isTabRoot = useNavigationState(state => state?.routes[0]?.key) === route.key;

  // We don't put the title in the various Screens because we define it in the NavigationListItem
  // so we're always consistent between setting name and header title.
  return (
    <Stack.Navigator initialRouteName={SettingsStackScreenComponents.settingsScreen} screenOptions={screenOptions}>
      <Stack.Screen
        name={SettingsStackScreenComponents.settingsScreen}
        component={SettingsScreen}
        options={{title: 'Settings', ...(isTabRoot ? {headerLeft: renderRootBackButton} : undefined)}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.backgroundConnectionSettingsScreen}
        component={BackgroundConnectionSettingsScreen}
        options={{title: 'Background Connection'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.formGalleryScreen}
        component={FormGalleryScreen}
        options={{title: 'Form Gallery'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.todayCardGalleryScreen}
        component={TodayCardGalleryScreen}
        options={{title: 'Today Card Gallery'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.testErrorScreen}
        component={TestErrorScreen}
        options={{title: 'Test Errors'}}
      />

      <Stack.Screen
        name={SettingsStackScreenComponents.socketSettingsScreen}
        component={SocketSettingsScreen}
        options={{title: 'Sockets'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.pushNotificationSettingsScreen}
        component={PushNotificationSettingsScreen}
        options={{title: 'Push Notifications'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.oobeSettingsScreen}
        component={OobeSettingsScreen}
        options={{title: 'OOBE'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.changeUsernameScreen}
        component={ChangeUsernameScreen}
        options={{title: 'Change Username'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.createAltAccountScreen}
        component={CreateAltAccountScreen}
        options={{title: 'Create Alt Account'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.changePasswordScreen}
        component={ChangePasswordScreen}
        options={{title: 'Change Password'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.loginScreen}
        component={LoginScreen}
        options={{title: 'Login'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.registerConductScreen}
        component={RegisterConductScreen}
        options={{title: 'Code of Conduct'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.registerScreen}
        component={RegisterScreen}
        options={{title: 'New Account'}}
      />
      <Stack.Screen
        name={CommonStackComponents.recoveryKeyScreen}
        component={RecoveryKeyScreen}
        options={{title: 'Recovery Key', gestureEnabled: false, headerLeft: () => null}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.accountManagementScreen}
        component={AccountManagementScreen}
        options={{title: 'Account Management'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.featureSettingsScreen}
        component={FeatureSettingsScreen}
        options={{title: 'Manage Features'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.notificationPollerSettingsScreen}
        component={NotificationPollerSettingsScreen}
        options={{title: 'Notification Polling'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.checkpointSettingScreen}
        component={CheckpointSettingScreen}
        options={{title: 'Checkpoints'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.checkpointPreviewSettingScreen}
        component={CheckpointPreviewSettingScreen}
        options={{title: 'Checkpoint Preview'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.loadingSettingScreen}
        component={LoadingSettingScreen}
        options={{title: 'Loading'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.cruiseSettingsScreen}
        component={CruiseSettingsScreen}
        options={{title: 'Cruise Settings'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.userInfoSettingsScreen}
        component={AccountInfoSettingsScreen}
        options={{title: 'Account Info'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.aboutSettingsScreen}
        component={AboutSettingsScreen}
        options={{title: 'About'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.querySettingsScreen}
        component={QuerySettingsScreen}
        options={{title: 'Query Client'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.queryKeysSettingsScreen}
        component={QueryKeysSettingsScreen}
        options={{title: 'Query Keys'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.queryDataSettingsScreen}
        component={QueryDataSettingsScreen}
        options={{title: 'Query Data'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.timeSettingsScreen}
        component={TimeSettingsScreen}
        options={{title: 'Time Settings'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.accountsSettingsScreen}
        component={AccountsSettingsScreen}
        options={{title: 'Accounts'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.sessionDetailsScreen}
        component={SessionDetailsScreen}
        options={{title: 'Session Details'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.loggingSettingsScreen}
        component={LoggingSettingsScreen}
        options={{title: 'Logging'}}
      />
      <Stack.Screen
        name={SettingsStackScreenComponents.logViewerScreen}
        component={LogViewerScreen}
        options={{title: 'View Logs'}}
      />
      <Stack.Screen
        name={CommonStackComponents.notificationLogScreen}
        component={NotificationLogScreen}
        options={{title: 'Notification Log'}}
      />
    </Stack.Navigator>
  );
};
