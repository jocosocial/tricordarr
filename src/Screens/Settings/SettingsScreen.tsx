import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {SettingsHeaderTitle} from '#src/Components/Navigation/SettingsHeaderTitle';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {ListPaneTitlesContext} from '#src/Context/Contexts/ListPaneTitlesContext';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.settingsScreen>;

/**
 * The Settings menu. On a tablet with room for two panes it is the list, the page picked opens beside it, and the rows
 * show only their titles.
 */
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
        <ListPaneTitlesContext.Provider value={true}>
          <RowGroup title={'General'}>
            <NavigationListItem
              title={'Accounts'}
              description={'Switch between, add and remove the accounts on this device.'}
              navPath={AppPaths.accountsSettings()}
            />
            <NavigationListItem
              title={'Server URL'}
              description={'URL of the Twitarr server.'}
              navPath={AppPaths.configServerUrl()}
            />
            <NavigationListItem
              title={'Appearance'}
              description={'Theme and styling options for this app.'}
              navPath={AppPaths.appearanceSettings()}
            />
          </RowGroup>
          <RowGroup title={'Notifications'}>
            <NavigationListItem
              title={'Push Notifications'}
              description={'Configure what events you wish to trigger a push notification.'}
              navPath={AppPaths.pushNotificationSettings()}
            />
            <NavigationListItem
              title={'Background Worker'}
              description={'Manage the worker that maintains a connection to the server when this app is not running.'}
              navPath={AppPaths.backgroundConnectionSettings()}
            />
            <NavigationListItem
              title={'Polling'}
              description={'Configure periodic notification updates that happen while the app is running.'}
              navPath={AppPaths.notificationPollerSettings()}
            />
            <NavigationListItem
              title={'Notification Log'}
              description={'A record of every event this device received from the Twitarr server.'}
              navPath={AppPaths.notificationLog()}
            />
          </RowGroup>
          <RowGroup title={'Content'}>
            <NavigationListItem
              title={'Drafts & Pending'}
              description={'Unsent content saved on this device: drafts, and anything waiting to be sent.'}
              navPath={AppPaths.draftsSettings()}
            />
            <NavigationListItem
              title={'Chat Settings'}
              description={'Settings for Seamail and KrakenTalk.'}
              navPath={AppPaths.chatSettings()}
            />
            <NavigationListItem
              title={'Forum Settings'}
              description={'Settings for Forum threads and categories.'}
              navPath={AppPaths.forumSettings()}
            />
            <NavigationListItem
              title={'Image Settings'}
              description={'Manage settings for images.'}
              navPath={AppPaths.imageSettings()}
            />
            <NavigationListItem
              title={'LFG Settings'}
              description={'Settings for community organized events.'}
              navPath={AppPaths.lfgSettings()}
            />
            <NavigationListItem
              title={'Schedule Settings'}
              description={'Settings related to the day and schedule.'}
              navPath={AppPaths.eventSettings()}
            />
            <NavigationListItem
              title={'Share Settings'}
              description={'Setings for sharing content with other users and apps.'}
              navPath={AppPaths.shareSettings()}
            />
            <NavigationListItem
              title={'Today Settings'}
              description={'Choose which cards appear on the Today screen.'}
              navPath={AppPaths.todaySettings()}
            />
          </RowGroup>
          <RowGroup title={'Troubleshooting'}>
            <NavigationListItem
              title={'Logging'}
              description={'Configure app logging and export log files.'}
              navPath={AppPaths.loggingSettings()}
            />
            <NavigationListItem
              title={'Time'}
              description={'Clock and time settings for this app.'}
              navPath={AppPaths.timeSettings()}
            />
            <NavigationListItem
              title={'Cruise Settings'}
              description={'Settings for the cruise.'}
              navPath={AppPaths.cruiseSettings()}
            />
            <NavigationListItem
              title={'Manage Features'}
              description={'Show server feature state and manage experiments.'}
              navPath={AppPaths.featureSettings()}
            />
            <NavigationListItem
              title={'Query Client'}
              description={'Settings for the Twitarr API client.'}
              navPath={AppPaths.querySettings()}
            />
            <NavigationListItem
              title={'About'}
              description={'Show version information about this app and your device.'}
              navPath={AppPaths.aboutSettings()}
            />
          </RowGroup>
          {appConfig.enableDeveloperOptions && (
            <>
              <RowGroup title={'Developers'}>
                <NavigationListItem
                  title={'Errors'}
                  description={'Generate test error messages.'}
                  navPath={AppPaths.testError()}
                />
                <NavigationListItem
                  title={'Form Gallery'}
                  description={'Preview every form field to check layout and spacing.'}
                  navPath={AppPaths.formGallery()}
                />
                <NavigationListItem
                  title={'Text Gallery'}
                  description={'Preview every text style at the chosen text size.'}
                  navPath={AppPaths.textGallery()}
                />
                <NavigationListItem
                  title={'Today Card Gallery'}
                  description={'Preview every Today card layout to check spacing.'}
                  navPath={AppPaths.todayCardGallery()}
                />
                <NavigationListItem
                  title={'Sockets'}
                  description={'Manage websocket internals.'}
                  navPath={AppPaths.socketSettings()}
                />
                <NavigationListItem
                  title={'Checkpoints'}
                  description={'Preview each of the checkpoint screens.'}
                  navPath={AppPaths.checkpointSetting()}
                />
                <NavigationListItem
                  title={'Out-of-box Experience'}
                  description={'Internal OOBE information.'}
                  navPath={AppPaths.oobeSettings()}
                />
              </RowGroup>
            </>
          )}
        </ListPaneTitlesContext.Provider>
      </ScrollingContentView>
    </AppView>
  );
};
