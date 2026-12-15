import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Divider} from 'react-native-paper';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {SettingsHeaderTitle} from '#src/Components/Navigation/SettingsHeaderTitle';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

export type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.settingsScreen>;

export const SettingsScreen = ({navigation}: Props) => {
  const {appConfig} = useConfig();
  const getHeaderTitle = useCallback(() => <SettingsHeaderTitle />, []);
  useEffect(() => {
    navigation.setOptions({
      headerTitle: getHeaderTitle,
    });
  }, [getHeaderTitle, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <View>
          <Divider bold={true} />
          <ListSection>
            <ListSubheader>General</ListSubheader>
            <NavigationListItem
              title={'Accounts'}
              description={'Switch between, add and remove the accounts on this device.'}
              navComponent={SettingsStackScreenComponents.accountsSettingsScreen}
            />
            <NavigationListItem
              title={'Server URL'}
              description={'URL of the Twitarr server.'}
              navComponent={CommonStackComponents.configServerUrlScreen}
            />
            <NavigationListItem
              title={'Appearance'}
              description={'Theme and styling options for this app.'}
              navComponent={CommonStackComponents.appearanceSettingsScreen}
            />
          </ListSection>
          <Divider bold={true} />
          <ListSection>
            <ListSubheader>Notifications</ListSubheader>
            <NavigationListItem
              title={'Push Notifications'}
              description={'Configure what events you wish to trigger a push notification.'}
              navComponent={SettingsStackScreenComponents.pushNotificationSettingsScreen}
            />
            <NavigationListItem
              title={'Background Worker'}
              description={'Manage the worker that maintains a connection to the server when this app is not running.'}
              navComponent={SettingsStackScreenComponents.backgroundConnectionSettingsScreen}
            />
            <NavigationListItem
              title={'Polling'}
              description={'Configure periodic notification updates that happen while the app is running.'}
              navComponent={SettingsStackScreenComponents.notificationPollerSettingsScreen}
            />
            <NavigationListItem
              title={'Notification Log'}
              description={'A record of every event this device received from the Twitarr server.'}
              navComponent={CommonStackComponents.notificationLogScreen}
            />
          </ListSection>
          <Divider bold={true} />
          <ListSection>
            <ListSubheader>Content</ListSubheader>
            <NavigationListItem
              title={'Drafts'}
              description={'Unsent forum posts and chat messages saved on this device.'}
              navComponent={CommonStackComponents.draftsSettingsScreen}
            />
            <NavigationListItem
              title={'Chat Settings'}
              description={'Settings for Seamail and KrakenTalk.'}
              navComponent={CommonStackComponents.chatSettingsScreen}
            />
            <NavigationListItem
              title={'Forum Settings'}
              description={'Settings for Forum threads and categories.'}
              navComponent={CommonStackComponents.forumSettingsScreen}
            />
            <NavigationListItem
              title={'Image Settings'}
              description={'Manage settings for images.'}
              navComponent={CommonStackComponents.imageSettingsScreen}
            />
            <NavigationListItem
              title={'LFG Settings'}
              description={'Settings for community organized events.'}
              navComponent={CommonStackComponents.lfgSettingsScreen}
            />
            <NavigationListItem
              title={'Schedule Settings'}
              description={'Settings related to the day and schedule.'}
              navComponent={CommonStackComponents.eventSettingsScreen}
            />
            <NavigationListItem
              title={'Share Settings'}
              description={'Setings for sharing content with other users and apps.'}
              navComponent={CommonStackComponents.shareSettingsScreen}
            />
            <NavigationListItem
              title={'Today Settings'}
              description={'Choose which cards appear on the Today screen.'}
              navComponent={CommonStackComponents.todaySettingsScreen}
            />
          </ListSection>
          <Divider bold={true} />
          <ListSection>
            <ListSubheader>Troubleshooting</ListSubheader>
            <NavigationListItem
              title={'Logging'}
              description={'Configure app logging and export log files.'}
              navComponent={SettingsStackScreenComponents.loggingSettingsScreen}
            />
            <NavigationListItem
              title={'Time'}
              description={'Clock and time settings for this app.'}
              navComponent={CommonStackComponents.timeSettingsScreen}
            />
            <NavigationListItem
              title={'Cruise Settings'}
              description={'Settings for the cruise.'}
              navComponent={CommonStackComponents.cruiseSettingsScreen}
            />
            <NavigationListItem
              title={'Manage Features'}
              description={'Show server feature state and manage experiments.'}
              navComponent={SettingsStackScreenComponents.featureSettingsScreen}
            />
            <NavigationListItem
              title={'Query Client'}
              description={'Settings for the Twitarr API client.'}
              navComponent={SettingsStackScreenComponents.querySettingsScreen}
            />
            <NavigationListItem
              title={'About'}
              description={'Show version information about this app and your device.'}
              navComponent={SettingsStackScreenComponents.aboutSettingsScreen}
            />
          </ListSection>
          {appConfig.enableDeveloperOptions && (
            <>
              <Divider bold={true} />
              <ListSection>
                <ListSubheader>Developers</ListSubheader>
                <NavigationListItem
                  title={'Errors'}
                  description={'Generate test error messages.'}
                  navComponent={SettingsStackScreenComponents.testErrorScreen}
                />
                <NavigationListItem
                  title={'Form Gallery'}
                  description={'Preview every form field to check layout and spacing.'}
                  navComponent={SettingsStackScreenComponents.formGalleryScreen}
                />
                <NavigationListItem
                  title={'Today Card Gallery'}
                  description={'Preview every Today card layout to check spacing.'}
                  navComponent={SettingsStackScreenComponents.todayCardGalleryScreen}
                />
                <NavigationListItem
                  title={'Sockets'}
                  description={'Manage websocket internals.'}
                  navComponent={SettingsStackScreenComponents.socketSettingsScreen}
                />
                <NavigationListItem
                  title={'Checkpoints'}
                  description={'Preview each of the checkpoint screens.'}
                  navComponent={SettingsStackScreenComponents.checkpointSettingScreen}
                />
                <NavigationListItem
                  title={'Out-of-box Experience'}
                  description={'Internal OOBE information.'}
                  navComponent={SettingsStackScreenComponents.oobeSettingsScreen}
                />
              </ListSection>
            </>
          )}
        </View>
      </ScrollingContentView>
    </AppView>
  );
};
