import React, {useCallback, useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {HelperText} from '#src/Components/Text/HelperText';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {BatteryOptimizationSettingsView} from '#src/Components/Views/Settings/BatteryOptimizationSettingsView';
import {NotificationPermissionWarningView} from '#src/Components/Views/Warnings/NotificationPermissionWarningView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useEnableUserNotification} from '#src/Context/Contexts/EnableUserNotificationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useAccountNotifications} from '#src/Hooks/Account/useAccountNotifications';
import {accountLabel} from '#src/Libraries/Account';
import {createLogger} from '#src/Libraries/Logger';
import {startPushProvider, stopPushProvider} from '#src/Libraries/Notifications/Push';
import {getBackgroundStatuses} from '#src/Libraries/Notifications/Push/BackgroundStatus';
import type {PerAccountStatus} from '#src/Types/BackgroundConnection';

import NativeTricordarrModule from '#specs/NativeTricordarrModule';

const logger = createLogger('BackgroundConnectionSettingsAndroidView.tsx');

export const BackgroundConnectionSettingsAndroidView = () => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const [refreshing, setRefreshing] = useState(false);
  const {enableUserNotifications} = useEnableUserNotification();
  const {appConfig, updateAppConfig} = useConfig();
  const {notifications, updateAccountNotifications} = useAccountNotifications();
  const {accounts, currentAccount} = useSession();
  const [statuses, setStatuses] = useState<PerAccountStatus[]>([]);
  const [enable, setEnable] = useState(appConfig.enableBackgroundWorker);

  /**
   * Pull the background socket statuses from native, which is the source of truth. There is one
   * per account the service is connected for, shown with the active account first.
   */
  const fetchStatus = useCallback(async () => {
    const all = await getBackgroundStatuses();
    const activeAccountID = currentAccount?.accountID;
    setStatuses([
      ...all.filter(status => status.accountID === activeAccountID),
      ...all.filter(status => status.accountID !== activeAccountID),
    ]);
  }, [currentAccount?.accountID]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStatus()
      .catch(error => logger.error('Failed to fetch background status', error))
      .finally(() => setRefreshing(false));
  }, [fetchStatus]);

  useEffect(() => {
    fetchStatus().catch(error => logger.error('Failed to fetch background status', error));
    const subscription = NativeTricordarrModule.onBackgroundStatusChanged(() => {
      fetchStatus().catch(error => logger.error('Failed to fetch background status', error));
    });
    return () => subscription.remove();
  }, [fetchStatus]);

  // useBackHandler(() => {
  //   navigation.replace(SettingsStackScreenComponents.settingsScreen);
  //   return true;
  // });

  const handleEnable = () => {
    const newValue = !appConfig.enableBackgroundWorker;
    updateAppConfig({
      enableBackgroundWorker: newValue,
    });
    setEnable(newValue);
  };

  const handleBackgroundNotifications = () => {
    if (notifications) {
      updateAccountNotifications({backgroundNotifications: !notifications.backgroundNotifications});
    }
  };

  const handleKeepRunningAfterCruise = () => {
    updateAppConfig({
      keepRunningAfterCruise: !appConfig.keepRunningAfterCruise,
    });
  };

  /**
   * Name of the account a status belongs to, for its section header.
   */
  const statusTitle = (status: PerAccountStatus) => {
    const account = accounts.find(a => a.accountID === status.accountID);
    return account ? accountLabel(account) : 'Unknown Account';
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <NotificationPermissionWarningView />
        <ListSection>
          <ListSubheader>About</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true}>
          <Text style={commonStyles.marginBottomSmall}>
            The background worker (which Android calls a Foreground Service) is necessary to enable push notifications
            in an off-grid environment. It runs on its own, so notifications keep arriving after the app is closed.
          </Text>
          <Text>
            Android Law™ currently requires the app to display a notification that this worker has started. You can
            safely dismiss the notification and the worker will continue to run.
          </Text>
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Settings</ListSubheader>
        </ListSection>
        <FormView>
          <SwitchRow
            testID={'enableBackgroundWorker-switch'}
            label={'Enable Background Worker'}
            onValueChange={handleEnable}
            helperText={'Use this to disable the worker if it is causing problems.'}
            value={enable}
          />
          <SwitchRow
            testID={'keepRunningAfterCruise-switch'}
            label={'Keep Running After the Cruise'}
            onValueChange={handleKeepRunningAfterCruise}
            helperText={
              'After the cruise ends, the worker stops restarting itself when the phone reboots or the app updates. Opening the app still starts it.'
            }
            value={appConfig.keepRunningAfterCruise}
          />
          {currentAccount && (
            <SwitchRow
              testID={'backgroundNotifications-switch'}
              label={'Notify When Not Active'}
              onValueChange={handleBackgroundNotifications}
              helperText={
                'Keep getting notifications for this account while you are using another one. Each account kept connected uses a little more battery.'
              }
              value={notifications?.backgroundNotifications ?? false}
            />
          )}
        </FormView>
        {statuses.length === 0 && (
          <ListSection>
            <ListSubheader>Status</ListSubheader>
            <DataFieldListItem title={'Socket State'} description={'Not connected for any account'} />
          </ListSection>
        )}
        {statuses.map(status => (
          <ListSection key={status.accountID}>
            <ListSubheader>Status: {statusTitle(status)}</ListSubheader>
            <DataFieldListItem
              title={'Previous Start'}
              description={<RelativeTimeTag date={status.startedAt ? new Date(status.startedAt) : undefined} />}
            />
            <DataFieldListItem title={'Socket State'} description={status.state ?? 'Unknown'} />
            <DataFieldListItem
              title={'Last Healthcheck'}
              description={
                status.lastHealthcheckAt ? (
                  <RelativeTimeTag date={new Date(status.lastHealthcheckAt)} />
                ) : (
                  <Text>Unknown</Text>
                )
              }
            />
            {status.lastHealthcheckAt && (
              <DataFieldListItem
                title={'Last Healthcheck Result'}
                description={status.lastHealthcheckSuccess ? 'Success' : 'Failure'}
              />
            )}
            <DataFieldListItem title={'Failed Count'} description={String(status.failedCount ?? 0)} />
            {status.lastError && <DataFieldListItem title={'Last Error'} description={status.lastError} />}
          </ListSection>
        ))}
        <PaddedContentView padBottom={false} />
        <PaddedContentView padSides={false}>
          <HelperText type={'info'} style={{color: theme.colors.onBackground}}>
            You can pull to refresh this page if you believe the WebSocket state is out of date.
          </HelperText>
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Control</ListSubheader>
        </ListSection>
        <DataFieldListItem title={'Enabled'} description={String(enableUserNotifications)} />
        <PaddedContentView>
          <PrimaryActionButton
            testID={'start-button'}
            buttonText={'Start'}
            buttonColor={theme.colors.twitarrPositiveButton}
            onPress={() => startPushProvider().then(() => onRefresh())}
            style={[commonStyles.marginTopSmall]}
          />
          <PrimaryActionButton
            testID={'stop-button'}
            buttonText={'Stop'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={() =>
              stopPushProvider()
                .then(() => onRefresh())
                .catch(error => logger.error('Failed to stop push provider', error))
            }
            style={[commonStyles.marginTopSmall]}
          />
        </PaddedContentView>
        <PaddedContentView padSides={false}>
          <HelperText type={'info'} style={{color: theme.colors.onBackground}}>
            Note: It may take a few seconds for the worker notification to appear on start.
          </HelperText>
        </PaddedContentView>
        <BatteryOptimizationSettingsView />
      </ScrollingContentView>
    </AppView>
  );
};
