import {Formik} from 'formik';
import React, {useCallback, useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SocketControlView} from '#src/Components/Views/SocketControlView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSocket} from '#src/Context/Contexts/SocketContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {WebSocketState} from '#src/Libraries/Network/Websockets';

export const SocketSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const [refreshing, setRefreshing] = useState(false);
  const {closeNotificationSocket, notificationSocket} = useSocket();
  const {commonStyles} = useStyles();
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
        <Formik initialValues={{}} onSubmit={() => {}}>
          <>
            <ListSection>
              <ListSubheader>Notification Socket</ListSubheader>
              <FormView>
                <DataFieldListItem title={'Socket State'} description={notificationSocketState} />
                <PaddedContentView padSides={false}>
                  <BooleanField
                    name={'enableNotificationSocket'}
                    testID={'enableNotificationSocket-switch'}
                    label={'Enable'}
                    value={appConfig.enableNotificationSocket}
                    onPress={toggleNotificationSocket}
                    helperText={
                      'Used for general purpose notifications across all app features. Not used for background connection.'
                    }
                    style={commonStyles.paddingHorizontalSmall}
                  />
                </PaddedContentView>
                <PaddedContentView>
                  <SocketControlView
                    title={'Reset Notification Socket'}
                    disabled={!appConfig.enableNotificationSocket}
                    onReset={closeNotificationSocket}
                  />
                  <Text variant={'bodyMedium'}>
                    This triggers a socket close and open. The socket can be disabled or more persistently closed by
                    disabling it above. You may need to refresh this screen for current state.
                  </Text>
                </PaddedContentView>
              </FormView>
            </ListSection>
            <ListSection>
              <ListSubheader>Fez Socket</ListSubheader>
              <FormView>
                <PaddedContentView padSides={false}>
                  <BooleanField
                    name={'enableFezSocket'}
                    testID={'enableFezSocket-switch'}
                    label={'Enable'}
                    value={appConfig.enableFezSocket}
                    onPress={toggleFezSocket}
                    helperText={
                      'Opened when a fez is loaded. Provides membership change messages in addition to content updates.'
                    }
                    style={commonStyles.paddingHorizontalSmall}
                  />
                </PaddedContentView>
              </FormView>
            </ListSection>
          </>
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
