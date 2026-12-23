import React, {useState} from 'react';
import {Alert} from 'react-native';
import {Text} from 'react-native-paper';
import {z} from 'zod';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createLogger} from '#src/Libraries/Logger';
import {useHealthQuery} from '#src/Queries/Client/ClientQueries';
import {useOpenQuery} from '#src/Queries/OpenQuery';

const logger = createLogger('TestErrorScreen.tsx');

export const TestErrorScreen = () => {
  const {theme} = useAppTheme();
  const {snackbarPayload, setSnackbarPayload} = useSnackbar();
  const {commonStyles} = useStyles();
  const {refetch: refetchErrorQuery, isFetching: isFetchingError} = useOpenQuery('/nonexistant', {
    schema: z.unknown(),
    enabled: false,
  });
  const {errorCount} = useSwiftarrQueryClient();
  const {refetch: refetchSuccessQuery, isFetching: isFetchingSuccess} = useHealthQuery({
    enabled: false,
  });
  const [fault, setFault] = useState(false);

  const onAlert = () => {
    Alert.alert('Help', 'This is a test', [{text: 'OK', onPress: () => logger.info('Alert dismissed.')}]);
  };

  const triggerCriticalFault = () => setFault(true);

  // Async-throw cases: none of these are caught by a render boundary, so they exercise the global
  // exception handler and unhandled-rejection tracker (see src/Libraries/Logger/ErrorHandlers.ts).
  const triggerTimeoutThrow = () => {
    setTimeout(() => {
      throw new Error('Test uncaught error thrown in setTimeout');
    }, 0);
  };

  const triggerHandlerThrow = () => {
    // Mimics a socket message listener that throws while handling a message.
    const fakeSocketHandler = (data: string) => {
      JSON.parse(data);
    };
    setTimeout(() => fakeSocketHandler('{not valid json'), 0);
  };

  const triggerUnhandledRejection = () => {
    void new Promise((_resolve, reject) => reject(new Error('Test unhandled promise rejection')));
  };

  if (fault) {
    throw Error('Critical Fault');
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={isFetchingError || isFetchingSuccess} enabled={false} />}>
        <PaddedContentView padTop={true}>
          <Text>Snackbar: {snackbarPayload?.message}</Text>
          <PrimaryActionButton
            testID={'snackbar-button'}
            buttonText={'Snackbar'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={() => setSnackbarPayload({message: 'This is a snackbar error.'})}
            style={[commonStyles.marginTopSmall]}
          />
          <Text>Alert</Text>
          <PrimaryActionButton
            testID={'alert-button'}
            buttonText={'Alert'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={onAlert}
            style={[commonStyles.marginTopSmall]}
          />
        </PaddedContentView>
        <PaddedContentView>
          <Text>{errorCount}</Text>
          <PrimaryActionButton
            testID={'failQuery-button'}
            buttonText={'Fail Query'}
            onPress={refetchErrorQuery}
            buttonColor={theme.colors.twitarrNegativeButton}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'successQuery-button'}
            buttonText={'Success Query'}
            onPress={refetchSuccessQuery}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'triggerCriticalFault-button'}
            buttonText={'Trigger Critical Fault'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={triggerCriticalFault}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'triggerTimeoutThrow-button'}
            buttonText={'Throw in setTimeout'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={triggerTimeoutThrow}
          />
          <PrimaryActionButton
            testID={'triggerHandlerThrow-button'}
            buttonText={'Throw in Socket-Style Handler'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={triggerHandlerThrow}
            style={[commonStyles.marginTopSmall]}
          />
          <PrimaryActionButton
            testID={'triggerUnhandledRejection-button'}
            buttonText={'Unhandled Promise Rejection'}
            buttonColor={theme.colors.twitarrNegativeButton}
            onPress={triggerUnhandledRejection}
            style={[commonStyles.marginTopSmall]}
          />
        </PaddedContentView>
      </ScrollingContentView>
      <BaseFABGroup testID={'testError-fab'} actions={[]} />
    </AppView>
  );
};
