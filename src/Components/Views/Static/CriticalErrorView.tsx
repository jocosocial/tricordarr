import {useQueryClient} from '@tanstack/react-query';
import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BoldText} from '#src/Components/Text/BoldText';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {defaultAppConfig} from '#src/Libraries/AppConfig';
import {flushLogs, getCurrentLogFile} from '#src/Libraries/Logger';
import {hideSplash} from '#src/Libraries/Splash';
import {saveTextToPickedDirectory} from '#src/Libraries/Storage/saveTextToPickedDirectory';
import {SessionStorage} from '#src/Libraries/Storage/SessionStorage';

interface CriticalErrorViewProps {
  error: Error;
  resetError: Function;
}

/**
 * This is a standalone view that can be used to display a critical error.
 * It is not part of the navigation stack and can be used to display a critical error
 * in a standalone context. Thus it cannot rely on AppView.
 */
export const CriticalErrorView = (props: CriticalErrorViewProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [showStack, setShowStack] = React.useState(false);
  const [showSessions, setShowSessions] = React.useState(false);
  const [sessionsJson, setSessionsJson] = React.useState<string | null>(null);
  const [isLoadingSessions, setIsLoadingSessions] = React.useState(false);
  const [isSavingLogs, setIsSavingLogs] = React.useState(false);
  const [saveLogsMessage, setSaveLogsMessage] = React.useState<string | null>(null);
  const {signOut, clearAllSessions} = useSession();
  const {updateAppConfig} = useConfig();
  const {setString: copyToClipboard} = useClipboard();

  // An error during startup leaves no navigator to do this.
  React.useEffect(hideSplash, []);

  const styles = StyleSheet.create({
    screen: {
      ...commonStyles.flex,
      backgroundColor: theme.colors.background,
      paddingTop: insets.top,
      paddingBottom: insets.bottom,
    },
    outerContainer: {
      ...commonStyles.flex,
      ...commonStyles.justifyCenter,
      ...commonStyles.alignItemsCenter,
    },
    innerContainer: {
      ...commonStyles.justifyCenter,
      ...commonStyles.alignItemsCenter,
    },
    contentContainer: {
      ...commonStyles.marginVerticalSmall,
    },
  });

  const toggleShowStack = () => setShowStack(!showStack);

  const toggleShowSessions = async () => {
    if (showSessions) {
      setShowSessions(false);
      setSessionsJson(null);
      return;
    }
    setIsLoadingSessions(true);
    try {
      const [accounts, sessions, serverProfiles, lastSessionID] = await Promise.all([
        SessionStorage.getAccounts(),
        SessionStorage.getSessions(),
        SessionStorage.getServerProfiles(),
        SessionStorage.getLastSessionID(),
      ]);
      setSessionsJson(
        JSON.stringify(
          {
            lastSessionID,
            accounts,
            sessions,
            serverProfiles,
          },
          null,
          2,
        ),
      );
      setShowSessions(true);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  const copySessionsToClipboard = () => {
    if (sessionsJson) {
      copyToClipboard(sessionsJson);
    }
  };

  const resetAppConfig = async () => {
    updateAppConfig(defaultAppConfig);
  };

  /**
   * Saves the current log file directly, bypassing the download bottom sheet:
   * its BottomSheetModalProvider lives inside ShellProvider, which is a child of
   * the error boundary this view is a fallback for, so that context is unavailable here.
   */
  const handleSaveLogs = async () => {
    setIsSavingLogs(true);
    setSaveLogsMessage(null);
    try {
      await flushLogs();

      const logFile = getCurrentLogFile();
      if (!logFile.exists || !logFile.info().size) {
        setSaveLogsMessage('No log files found to export.');
        return;
      }

      const result = await saveTextToPickedDirectory({
        baseName: `tricordarr-${Math.floor(Date.now() / 1000)}`,
        mimeType: 'text/plain',
        contents: await logFile.text(),
      });
      if (result === 'saved') {
        setSaveLogsMessage('Log file saved.');
      }
    } catch (error) {
      setSaveLogsMessage(`Could not prepare log file: ${error}`);
    } finally {
      setIsSavingLogs(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollingContentView isStack={true} overScroll={true}>
        <View style={styles.outerContainer}>
          <PaddedContentView style={styles.innerContainer}>
            <View style={styles.contentContainer}>
              <AppIcon icon={AppIcons.error} size={150} onLongPress={toggleShowStack} />
            </View>
          </PaddedContentView>
        </View>
        <HelpTopicView>It's not you, it's me. Something has gone very wrong with this app.</HelpTopicView>
        <HelpTopicView title={'Name'}>{props.error.name}</HelpTopicView>
        <HelpTopicView title={'Message'}>{props.error.message}</HelpTopicView>
        <HelpTopicView>You can try to recover using the buttons below.</HelpTopicView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'reload-button'}
            buttonColor={theme.colors.twitarrNeutralButton}
            buttonText={'Reload'}
            onPress={() => props.resetError()}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'saveLogs-button'}
            buttonColor={theme.colors.twitarrNeutralButton}
            buttonText={'Save Logs'}
            onPress={handleSaveLogs}
            isLoading={isSavingLogs}
          />
        </PaddedContentView>
        {saveLogsMessage && (
          <PaddedContentView>
            <Text variant={'labelSmall'}>{saveLogsMessage}</Text>
          </PaddedContentView>
        )}
        <PaddedContentView>
          <PrimaryActionButton
            testID={'clearQueryCache-button'}
            buttonColor={theme.colors.twitarrNegativeButton}
            buttonText={'Clear Query Cache'}
            onPress={() => queryClient.clear()}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'signOut-button'}
            buttonColor={theme.colors.twitarrNegativeButton}
            buttonText={'Sign Out'}
            onPress={async () => await signOut()}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'clearSessions-button'}
            buttonColor={theme.colors.twitarrNegativeButton}
            buttonText={'Clear Sessions'}
            onPress={async () => await clearAllSessions()}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'resetConfig-button'}
            buttonColor={theme.colors.twitarrNegativeButton}
            buttonText={'Reset Config'}
            onPress={resetAppConfig}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'showSessions-button'}
            buttonColor={theme.colors.twitarrNeutralButton}
            buttonText={'Show Sessions'}
            onPress={toggleShowSessions}
            isLoading={isLoadingSessions}
          />
        </PaddedContentView>
        {showSessions && sessionsJson !== null && (
          <PaddedContentView>
            <BoldText>Sessions:</BoldText>
            <Pressable onLongPress={copySessionsToClipboard}>
              <Text variant={'labelSmall'} selectable={true}>
                {sessionsJson}
              </Text>
            </Pressable>
          </PaddedContentView>
        )}
        {showStack && (
          <PaddedContentView>
            <BoldText>Stack Trace:</BoldText>
            <Text variant={'labelSmall'} selectable={true}>
              {props.error.stack}
            </Text>
          </PaddedContentView>
        )}
      </ScrollingContentView>
    </View>
  );
};
