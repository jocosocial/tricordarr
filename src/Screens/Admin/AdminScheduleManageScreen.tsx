import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SchedApiKeyWarningView} from '#src/Components/Views/Warnings/SchedApiKeyWarningView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useSchedApiKey} from '#src/Hooks/Account/useSchedApiKey';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {usePickFile} from '#src/Hooks/UI/usePickFile';
import {parseSchedSessionExport} from '#src/Libraries/Admin/SchedSessionExport';
import {AppPaths} from '#src/Libraries/AppPaths';
import {createLogger} from '#src/Libraries/Logger';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {
  useSchedSessionFetchMutation,
  useSchedSessionRelayMutation,
  useSchedSessionUploadMutation,
  useScheduleReloadMutation,
  useScheduleUploadMutation,
} from '#src/Queries/Admin/ScheduleMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminScheduleManageScreen>;

const logger = createLogger('AdminScheduleManageScreen.tsx');

// What the picker offers for each kind of file. Providers disagree about an .ics file's type, so the
// generic ones are included.
const SCHED_EXPORT_MIME_TYPES = ['application/json', 'text/json', 'text/plain'];
const ICS_MIME_TYPES = ['text/calendar', 'application/ics', 'text/plain', 'application/octet-stream'];

/**
 * The controls for staging a schedule update on the server: fetch it from Sched (on the server or through this
 * device), paste a Sched export or an ICS file, or reload it from the server's own schedule URL.
 */
export const AdminScheduleManageScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminScheduleManageScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminScheduleManageScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const uploadMutation = useScheduleUploadMutation();
  const schedUploadMutation = useSchedSessionUploadMutation();
  const schedFetchMutation = useSchedSessionFetchMutation();
  const schedRelayMutation = useSchedSessionRelayMutation();
  const {schedBaseUrl} = useServerProfile();
  const {schedApiKey} = useSchedApiKey();
  const reloadMutation = useScheduleReloadMutation();
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const pickSchedExport = usePickFile('Sched export');
  const pickIcs = usePickFile('ICS file');
  const [reading, setReading] = useState(false);
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminScheduleHelp(), () => (
    <Item
      title={'Cruise Settings'}
      iconName={AppIcons.settings}
      testID={'cruiseSettings-headerButton'}
      onPress={() => openPath(AppPaths.cruiseSettings())}
    />
  ));
  // Each staging action replaces the schedule staged on the server, so only one may run at a time. The reload
  // job stages nothing and stays available.
  const staging =
    schedFetchMutation.isPending ||
    schedRelayMutation.isPending ||
    schedUploadMutation.isPending ||
    uploadMutation.isPending ||
    reading;
  const canRelayFromDevice = !!schedBaseUrl;
  const canRelaySessionsFromDevice = canRelayFromDevice && !!schedApiKey;

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  /**
   * Asks the user to pick a file, reads it as text, and hands the contents to `stage`. Nothing happens if the
   * user cancels. A file that cannot be read is reported and nothing is sent.
   */
  const pickAndRead = async (
    pick: (mimeTypes: string[]) => Promise<{text: () => Promise<string>} | undefined>,
    mimeTypes: string[],
    stage: (contents: string) => void,
  ) => {
    setReading(true);
    try {
      const file = await pick(mimeTypes);
      if (!file) {
        return;
      }
      stage(await file.text());
    } catch (error) {
      logger.error('Failed to read the picked schedule file', error);
      setSnackbarPayload({message: `Could not read file: ${error}`, messageType: 'error'});
    } finally {
      setReading(false);
    }
  };

  /**
   * Picks a Sched session export (JSON) and stages it on the server. A file that is not a JSON list is
   * rejected here rather than sent.
   */
  const onSchedUpload = () =>
    pickAndRead(pickSchedExport, SCHED_EXPORT_MIME_TYPES, contents => {
      const sessions = parseSchedSessionExport(contents);
      if (!sessions) {
        setSnackbarPayload({message: 'Not a Sched session export: expected a JSON array.', messageType: 'error'});
        return;
      }
      schedUploadMutation.mutate(sessions, {
        onSuccess: () => {
          setSnackbarPayload({message: 'Sched export uploaded. Verify the changes next.', messageType: 'success'});
        },
      });
    });

  /**
   * Picks an ICS file and stages it on the server.
   */
  const onIcsUpload = () =>
    pickAndRead(pickIcs, ICS_MIME_TYPES, contents => {
      uploadMutation.mutate(
        {schedule: contents},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Schedule uploaded. Verify the changes next.', messageType: 'success'});
          },
        },
      );
    });

  const onSchedFetch = () => {
    schedFetchMutation.mutate(undefined, {
      onSuccess: () => openPath(AppPaths.adminScheduleVerify()),
    });
  };

  /**
   * Fetches the session export from Sched on this device and stages it on the server. For when the server
   * cannot reach sched.com itself.
   */
  const onSchedRelay = () => {
    if (!schedApiKey) {
      return;
    }
    schedRelayMutation.mutate(
      {baseUrl: schedBaseUrl, apiKey: schedApiKey},
      {onSuccess: () => openPath(AppPaths.adminScheduleVerify())},
    );
  };

  return (
    <AppView>
      <SchedApiKeyWarningView />
      <ScrollingContentView isStack={true}>
        <ListSubheader>Device Relay</ListSubheader>
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'scheduleSchedRelay-button'}
            buttonText={'Fetch From Sched via This Device'}
            onPress={onSchedRelay}
            disabled={staging || !canRelaySessionsFromDevice}
            isLoading={schedRelayMutation.isPending}
          />
          {!canRelayFromDevice && (
            <Text>Set the Sched base URL in Settings, Developer, Cruise Settings to use this.</Text>
          )}
        </PaddedContentView>
        <ListSubheader>Server Update</ListSubheader>
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'scheduleSchedFetch-button'}
            buttonText={'Fetch From Sched'}
            buttonColor={theme.colors.twitarrNeutralButton}
            onPress={onSchedFetch}
            disabled={staging}
            isLoading={schedFetchMutation.isPending}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleReload-button'}
            buttonText={'Trigger Automatic Reload Job'}
            buttonColor={theme.colors.twitarrNeutralButton}
            onPress={() =>
              reloadMutation.mutate(undefined, {
                onSuccess: () => {
                  setSnackbarPayload({message: 'Schedule reload started.', messageType: 'success'});
                },
              })
            }
            disabled={reloadMutation.isPending}
            isLoading={reloadMutation.isPending}
          />
        </PaddedContentView>
        <ListSubheader>Upload</ListSubheader>
        <PaddedContentView padTop={true}>
          <Text>Upload schedule seed files from your device.</Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleSchedUpload-button'}
            buttonText={'Upload Sched Export'}
            onPress={onSchedUpload}
            disabled={staging}
            isLoading={schedUploadMutation.isPending}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'scheduleUpload-button'}
            buttonText={'Upload ICS'}
            onPress={onIcsUpload}
            disabled={staging}
            isLoading={uploadMutation.isPending}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
