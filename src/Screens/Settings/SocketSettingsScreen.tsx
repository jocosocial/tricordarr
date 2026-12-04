import React, {useCallback, useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SocketControlView} from '#src/Components/Views/SocketControlView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {WebSocketState} from '#src/Libraries/Network/Websockets';

export const SocketSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [refreshing, setRefreshing] = useState(false);
  const {closeNotificationSocket, notificationSocket} = useSocket();
  const [notificationSocketState, setNotificationSocketState] = useState(
    WebSocketState[notificationSocket?.readyState as keyof typeof WebSocketState],
  );

  async function toggleNotificationSocket() {
    updateAppConfig({
      ...appConfig,
      enableNotificationSocket: !appConfig.enableNotificationSocket,
    });
  }

  async function toggleFezSocket() {
    updateAppConfig({
      ...appConfig,
      enableFezSocket: !appConfig.enableFezSocket,
    });
  }

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setNotificationSocketState(WebSocketState[notificationSocket?.readyState as keyof typeof WebSocketState]);
    setRefreshing(false);
  }, [notificationSocket, setNotificationSocketState, setRefreshing]);

  useEffect(() => {
    onRefresh();
  }, [onRefresh]);

  return (
    <AppView>
      <ScrollingContentView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        isStack={true}>
        <FormSection
          title={'Notification Socket'}
          leading={<DataFieldListItem title={'Socket State'} description={notificationSocketState} />}>
          <SwitchRow
            testID={'enableNotificationSocket-switch'}
            label={'Enable'}
            value={appConfig.enableNotificationSocket}
            onValueChange={toggleNotificationSocket}
            helperText={
              'Used for general purpose notifications across all app features. Not used for background connection.'
            }
          />
          <SocketControlView
            title={'Reset Notification Socket'}
            disabled={!appConfig.enableNotificationSocket}
            onReset={closeNotificationSocket}
          />
          <Text variant={'bodyMedium'}>
            This triggers a socket close and open. The socket can be disabled or more persistently closed by disabling
            it above. You may need to refresh this screen for current state.
          </Text>
        </FormSection>
        <FormSection title={'Fez Socket'}>
          <SwitchRow
            testID={'enableFezSocket-switch'}
            label={'Enable'}
            value={appConfig.enableFezSocket}
            onValueChange={toggleFezSocket}
            helperText={
              'Opened when a fez is loaded. Provides membership change messages in addition to content updates.'
            }
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
