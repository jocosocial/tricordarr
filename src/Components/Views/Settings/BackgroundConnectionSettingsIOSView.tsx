import {Formik, FormikHelpers, FormikProps} from 'formik';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {FormView} from '#src/Components/Forms/FormView';
import {BackgroundConnectionSettingsForm} from '#src/Components/Forms/Settings/BackgroundConnectionSettingsForm';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {accountLabel} from '#src/Libraries/Account';
import {createLogger} from '#src/Libraries/Logger';
import {startPushProvider} from '#src/Libraries/Notifications/Push';
import {getBackgroundStatuses} from '#src/Libraries/Notifications/Push/BackgroundStatus';
import {getCurrentPushAccountID} from '#src/Libraries/Notifications/Push/PushAccounts';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {PerAccountStatus} from '#src/Structs/SocketStructs';
import {BackgroundConnectionSettingsFormValues} from '#src/Types/FormValues';

import NativeTricordarrModule from '#specs/NativeTricordarrModule';

const logger = createLogger('BackgroundConnectionSettingsIOSView.tsx');

interface ManagerStatus {
  isActive?: boolean;
  isEnabled?: boolean;
  matchSSIDs: string[];
  providerConfiguration?: string; // JSON string from native side
}

interface ForegroundProviderStatus {
  lastPing?: string;
  isActive?: boolean;
  socketPingInterval?: number;
}

export const BackgroundConnectionSettingsIOSView = () => {
  const {commonStyles} = useStyles();
  const {appConfig, updateAppConfig} = useConfig();
  const {preRegistrationMode} = usePreRegistration();
  const [enable, setEnable] = useState(appConfig.enableBackgroundWorker);
  const [fgsHealthTime, setFgsHealthTime] = useState(appConfig.fgsWorkerHealthTimer / 1000);
  const {data, refetch} = useUserNotificationDataQuery();
  const {theme} = useAppTheme();
  const {setSnackbarPayload} = useSnackbar();
  const formikRef = useRef<FormikProps<BackgroundConnectionSettingsFormValues>>(null);
  const {accounts, currentAccount} = useSession();
  const [managerStatus, setManagerStatus] = useState<ManagerStatus | null>(null);
  const [foregroundProviderStatus, setForegroundProviderStatus] = useState<ForegroundProviderStatus | null>(null);
  const [websocketStatuses, setWebsocketStatuses] = useState<PerAccountStatus[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), fetchManagerStatus(), fetchForegroundProviderStatus(), fetchWebsocketStatus()]);
    setRefreshing(false);
  }, [refetch]);

  const handleEnable = () => {
    const newValue = !appConfig.enableBackgroundWorker;
    updateAppConfig({
      ...appConfig,
      enableBackgroundWorker: newValue,
    });
    setEnable(newValue);
    setTimeout(() => {
      void fetchManagerStatus();
      void fetchForegroundProviderStatus();
      void fetchWebsocketStatus();
    }, 1000);
  };

  const handleHealthChange = (seconds: number) => {
    const newValue = 1000 * seconds;
    if (newValue !== appConfig.fgsWorkerHealthTimer) {
      updateAppConfig({
        ...appConfig,
        fgsWorkerHealthTimer: newValue,
      });
      setFgsHealthTime(seconds);
      // Restart the worker
    }
  };

  const resetDefaultValues = () => {
    if (data && data.shipWifiSSID) {
      updateAppConfig({
        ...appConfig,
        wifiNetworkNames: [data.shipWifiSSID],
      });
      formikRef.current?.resetForm({
        values: {
          wifiNetworkNames: [data.shipWifiSSID],
        },
      });
      void fetchManagerStatus();
    } else {
      setSnackbarPayload({
        message: 'No SSID found in server payload.',
        messageType: 'error',
      });
    }
  };

  /**
   * Handle changes to the WiFi network list.
   */
  const handleSubmit = (
    values: BackgroundConnectionSettingsFormValues,
    helpers: FormikHelpers<BackgroundConnectionSettingsFormValues>,
  ) => {
    updateAppConfig({
      ...appConfig,
      wifiNetworkNames: values.wifiNetworkNames,
    });
    helpers.setSubmitting(false);
    helpers.resetForm({
      values: {
        wifiNetworkNames: values.wifiNetworkNames,
      },
    });
    void fetchManagerStatus();
  };

  const handleBackgroundNotifications = () => {
    updateAppConfig({
      ...appConfig,
      backgroundNotifications: !appConfig.backgroundNotifications,
    });
  };

  /**
   * Name of the account a socket status belongs to, for its section header.
   */
  const statusTitle = (status: PerAccountStatus) => {
    const account = accounts.find(a => a.accountID === status.accountID);
    return account ? accountLabel(account) : 'Unknown Account';
  };

  const handleSetupManager = async () => {
    try {
      await startPushProvider();
      // Refresh status after recycling worker
      void fetchManagerStatus();
      void fetchForegroundProviderStatus();
      void fetchWebsocketStatus();
    } catch (error) {
      logger.error('Error reconfiguring the push provider:', error);
    }
  };

  const formatProviderConfigValue = (value: any): string => {
    if (value === null || value === undefined) {
      return 'null';
    }
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'number') {
      return String(value);
    }
    if (typeof value === 'string') {
      return value;
    }
    if (Array.isArray(value)) {
      return value.length > 0 ? value.join(', ') : '[]';
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value, null, 2);
      } catch {
        return String(value);
      }
    }
    return String(value);
  };

  const fetchManagerStatus = async () => {
    try {
      const status = await NativeTricordarrModule.getBackgroundPushManagerStatus();
      setManagerStatus(status);
    } catch (error) {
      logger.error('Failed to fetch manager status:', error);
    }
  };

  const fetchForegroundProviderStatus = async () => {
    try {
      const status = await NativeTricordarrModule.getForegroundPushProviderStatus();
      setForegroundProviderStatus(status);
    } catch (error) {
      logger.error('Failed to fetch foreground provider status:', error);
    }
  };

  const fetchWebsocketStatus = async () => {
    try {
      // One per account the providers are connected for, shown with the active account first.
      const [all, activeAccountID] = await Promise.all([getBackgroundStatuses(), getCurrentPushAccountID()]);
      setWebsocketStatuses([
        ...all.filter(status => status.accountID === activeAccountID),
        ...all.filter(status => status.accountID !== activeAccountID),
      ]);
    } catch (error) {
      logger.error('Failed to fetch websocket status:', error);
    }
  };

  /**
   * The provider configuration for display. Its accounts carry their tokens, so they are reduced
   * to names here.
   */
  const parseProviderConfiguration = (configJson?: string): Record<string, any> | null => {
    if (!configJson) {
      return null;
    }
    try {
      const config = JSON.parse(configJson);
      if (Array.isArray(config.accounts)) {
        config.accounts = config.accounts.map(
          (account: {username?: string; userID?: string; serverUrl?: string}) =>
            `${account.username || account.userID} (${account.serverUrl})`,
        );
      }
      return config;
    } catch (error) {
      logger.error('Failed to parse provider configuration JSON:', error);
      return null;
    }
  };

  useEffect(() => {
    void fetchManagerStatus();
    void fetchForegroundProviderStatus();
    void fetchWebsocketStatus();
  }, []);

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListSection>
          <ListSubheader>About</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true}>
          <Text style={commonStyles.marginBottomSmall}>
            The background worker extension is necessary to enable push notifications in an off-grid environment.
          </Text>
          <Text>
            Apple Law™ allows the worker to start only when joined to certain WiFi networks. You can manage that list of
            networks below.
          </Text>
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Settings</ListSubheader>
        </ListSection>
        <PaddedContentView padSides={false} padBottom={false}>
          <Formik initialValues={{}} onSubmit={() => {}}>
            <FormView>
              <BooleanField
                name={'enableBackgroundWorker'}
                testID={'enableBackgroundWorker-switch'}
                label={'Enable Background Worker'}
                onPress={handleEnable}
                style={commonStyles.paddingHorizontalSmall}
                helperText={'Use this to disable the worker if it is causing problems.'}
                value={enable}
                disabled={preRegistrationMode}
              />
              {currentAccount && (
                <BooleanField
                  name={'backgroundNotifications'}
                  testID={'backgroundNotifications-switch'}
                  label={'Notify When Not Active'}
                  onPress={handleBackgroundNotifications}
                  style={commonStyles.paddingHorizontalSmall}
                  helperText={`Keep getting notifications for ${accountLabel(currentAccount)} while you are using another account. Each account kept connected uses a little more battery.`}
                  value={appConfig.backgroundNotifications}
                  disabled={preRegistrationMode}
                />
              )}
              <SliderField
                name={'fgsWorkerHealthTimer'}
                testID={'fgsWorkerHealthTimer-slider'}
                label={'Healthcheck Interval'}
                value={fgsHealthTime}
                minimumValue={10}
                maximumValue={60}
                step={10}
                unit={'second'}
                helperText={
                  "Interval at which the app checks that the socket is open. Don't change this unless instructed to."
                }
                style={commonStyles.paddingHorizontalSmall}
                onSlidingComplete={handleHealthChange}
                disabled={preRegistrationMode}
              />
            </FormView>
          </Formik>
        </PaddedContentView>
        <PaddedContentView>
          <BackgroundConnectionSettingsForm
            formikRef={formikRef}
            initialValues={{wifiNetworkNames: appConfig.wifiNetworkNames || []}}
            onSubmit={handleSubmit}
            disabled={preRegistrationMode}
          />
          <PrimaryActionButton
            testID={'resetToDefaultNetworks-button'}
            disabled={
              (appConfig.wifiNetworkNames?.length === 1 && appConfig.wifiNetworkNames[0] === data?.shipWifiSSID) ||
              preRegistrationMode
            }
            onPress={resetDefaultValues}
            buttonText={'Reset to Default Networks'}
            style={commonStyles.marginTopSmall}
            buttonColor={theme.colors.twitarrNegativeButton}
          />
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Background Manager Status</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true} padSides={false} padBottom={false}>
          <HelpTopicView>
            The background manager handles push notifications when the app is closed and you are connected to one of the
            configured WiFi networks above. During normal operations it is expected to be active.
          </HelpTopicView>
        </PaddedContentView>
        {managerStatus && (
          <>
            <DataFieldListItem
              title={'Background Manager Networks'}
              description={managerStatus.matchSSIDs.length > 0 ? managerStatus.matchSSIDs.join(', ') : 'None'}
            />
            <DataFieldListItem
              title={'Background Manager Active'}
              description={managerStatus.isActive !== undefined ? (managerStatus.isActive ? 'Yes' : 'No') : 'Unknown'}
            />
            <DataFieldListItem
              title={'Background Manager Enabled'}
              description={managerStatus.isEnabled !== undefined ? (managerStatus.isEnabled ? 'Yes' : 'No') : 'Unknown'}
            />
          </>
        )}
        <DataFieldListItem title={'Server Default Network'} description={data?.shipWifiSSID} />

        <ListSection>
          <ListSubheader>Socket Status</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true} padSides={false} padBottom={false}>
          <HelpTopicView>
            There is one websocket connection per account. They may be run by either the background manager or the
            foreground provider, whichever is currently active. This reflects whichever of those most recently reported
            in.
          </HelpTopicView>
        </PaddedContentView>
        {websocketStatuses.length === 0 && (
          <DataFieldListItem title={'Socket State'} description={'Not connected for any account'} />
        )}
        {websocketStatuses.map(status => (
          <React.Fragment key={status.accountID}>
            <DataFieldListItem title={'Account'} description={statusTitle(status)} />
            <DataFieldListItem title={'Socket State'} description={status.state ?? 'Uninitialized'} />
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
            {status.lastError && (
              <>
                <DataFieldListItem title={'Last Error'} description={status.lastError} />
                <DataFieldListItem
                  title={'Last Error At'}
                  description={
                    status.lastErrorAt ? <RelativeTimeTag date={new Date(status.lastErrorAt)} /> : <Text>Unknown</Text>
                  }
                />
              </>
            )}
          </React.Fragment>
        ))}

        <ListSection>
          <ListSubheader>Background Provider Configuration</ListSubheader>
        </ListSection>
        {(() => {
          const providerConfig = parseProviderConfiguration(managerStatus?.providerConfiguration);
          return providerConfig ? (
            [...Object.entries(providerConfig)]
              .sort(([a], [b]) => a.localeCompare(b, undefined, {sensitivity: 'base'}))
              .map(([key, value]) => (
                <DataFieldListItem
                  key={key}
                  title={key}
                  description={formatProviderConfigValue(value)}
                  sensitive={key.toLowerCase().includes('token')}
                />
              ))
          ) : (
            <DataFieldListItem title={'Provider Configuration'} description={'Not available'} />
          );
        })()}
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'reconfigureProvider-button'}
            buttonText={'Reconfigure Provider'}
            onPress={handleSetupManager}
            disabled={preRegistrationMode}
            buttonColor={theme.colors.twitarrNeutralButton}
          />
        </PaddedContentView>
        <ListSection>
          <ListSubheader>Foreground Provider Status</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true} padSides={false} padBottom={false}>
          <HelpTopicView>
            The foreground provider handles push notifications when the app is open and you are not connected to one of
            the configured WiFi networks above. During normal operations it is not expected to be active and the ping
            time may be quite old.
          </HelpTopicView>
        </PaddedContentView>
        {foregroundProviderStatus && (
          <>
            <DataFieldListItem
              title={'Last Ping'}
              description={
                foregroundProviderStatus.lastPing ? (
                  <RelativeTimeTag date={new Date(foregroundProviderStatus.lastPing)} />
                ) : (
                  <Text>Never</Text>
                )
              }
            />
            <DataFieldListItem
              title={'Provider Active'}
              description={
                foregroundProviderStatus.isActive != null
                  ? foregroundProviderStatus.isActive
                    ? 'Yes'
                    : 'No'
                  : 'Unknown'
              }
            />
            <DataFieldListItem
              title={'Ping Interval'}
              description={
                foregroundProviderStatus.socketPingInterval != null
                  ? `${foregroundProviderStatus.socketPingInterval} seconds`
                  : 'Unknown'
              }
            />
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
