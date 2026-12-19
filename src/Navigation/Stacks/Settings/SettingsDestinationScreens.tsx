import React from 'react';

import {withoutForeignDestinationRoots} from '#src/Navigation/Stacks/Destination/DestinationScreens';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {AboutSettingsScreen} from '#src/Screens/Settings/AboutSettingsScreen';
import {AccountManagementScreen} from '#src/Screens/Settings/Account/AccountManagementScreen';
import {AccountsSettingsScreen} from '#src/Screens/Settings/Account/AccountsSettingsScreen';
import {ChangePasswordScreen} from '#src/Screens/Settings/Account/ChangePasswordScreen';
import {ChangeUsernameScreen} from '#src/Screens/Settings/Account/ChangeUsernameScreen';
import {CreateAltAccountScreen} from '#src/Screens/Settings/Account/CreateAltAccountScreen';
import {LoginScreen} from '#src/Screens/Settings/Account/LoginScreen';
import {RegisterConductScreen} from '#src/Screens/Settings/Account/RegisterConductScreen';
import {RegisterScreen} from '#src/Screens/Settings/Account/RegisterScreen';
import {SessionDetailsScreen} from '#src/Screens/Settings/Account/SessionDetailsScreen';
import {AccountInfoSettingsScreen} from '#src/Screens/Settings/Developer/AccountInfoSettingsScreen';
import {CheckpointPreviewSettingScreen} from '#src/Screens/Settings/Developer/CheckpointPreviewSettingScreen';
import {CheckpointSettingScreen} from '#src/Screens/Settings/Developer/CheckpointSettingScreen';
import {FeatureSettingsScreen} from '#src/Screens/Settings/Developer/FeatureSettingsScreen';
import {FormGalleryScreen} from '#src/Screens/Settings/Developer/FormGalleryScreen';
import {LoadingSettingScreen} from '#src/Screens/Settings/Developer/LoadingSettingScreen';
import {OobeSettingsScreen} from '#src/Screens/Settings/Developer/OobeSettingsScreen';
import {QueryDataSettingsScreen} from '#src/Screens/Settings/Developer/QueryDataSettingsScreen';
import {QueryKeysSettingsScreen} from '#src/Screens/Settings/Developer/QueryKeysSettingsScreen';
import {QuerySettingsScreen} from '#src/Screens/Settings/Developer/QuerySettingsScreen';
import {TestErrorScreen} from '#src/Screens/Settings/Developer/TestErrorScreen';
import {TextGalleryScreen} from '#src/Screens/Settings/Developer/TextGalleryScreen';
import {TodayCardGalleryScreen} from '#src/Screens/Settings/Developer/TodayCardGalleryScreen';
import {LoggingSettingsScreen} from '#src/Screens/Settings/LoggingSettingsScreen';
import {LogViewerScreen} from '#src/Screens/Settings/LogViewerScreen';
import {BackgroundConnectionSettingsScreen} from '#src/Screens/Settings/Notifications/BackgroundConnectionSettingsScreen';
import {NotificationPollerSettingsScreen} from '#src/Screens/Settings/Notifications/NotificationPollerSettingsScreen';
import {PushNotificationSettingsScreen} from '#src/Screens/Settings/Notifications/PushNotificationSettingsScreen';
import {SocketSettingsScreen} from '#src/Screens/Settings/SocketSettingsScreen';

/**
 * The Settings pages that only the Settings destination tab's stack registers: Account Management, Push Notifications,
 * Login and the rest. They are screens of that tab's own stack, one level, beside the Settings root
 * (`CommonScreens`) and the common screens. Used like CommonScreens: render the result inside a stack
 * navigator. The header titles live here rather than in the screens, so a title is the same wherever a page is listed.
 */
export const SettingsDestinationScreens = (Stack: {Screen: React.ComponentType<any>}) =>
  withoutForeignDestinationRoots(
    <>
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
        name={SettingsStackScreenComponents.textGalleryScreen}
        component={TextGalleryScreen}
        options={{title: 'Text Gallery'}}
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
    </>,
    undefined,
    'settings',
  );
