import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';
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
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useSchedApiKey} from '#src/Hooks/Account/useSchedApiKey';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useLocationSchedFetchMutation, useLocationSchedRelayMutation} from '#src/Queries/Admin/LocationMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminLocationsSchedScreen>;

export const AdminLocationsSchedScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminLocationsSchedScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Where to get the venue list from before reviewing it: Sched through this device, for when the server cannot reach
 * sched.com, or Sched through the server. Either one stages the list on the server and opens the review. A header
 * button opens Cruise Settings, where the Sched base URL and API key the device relay needs are entered.
 */
const AdminLocationsSchedScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const fetchMutation = useLocationSchedFetchMutation();
  const relayMutation = useLocationSchedRelayMutation();
  const {schedBaseUrl} = useServerProfile();
  const {schedApiKey} = useSchedApiKey();
  const {theme} = useAppTheme();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminLocationsHelp(), () => (
    <Item
      title={'Cruise Settings'}
      iconName={AppIcons.settings}
      testID={'cruiseSettings-headerButton'}
      onPress={() => openPath(AppPaths.cruiseSettings())}
    />
  ));
  // Each action replaces the list staged on the server, so only one may run at a time.
  const staging = fetchMutation.isPending || relayMutation.isPending;
  const canRelayFromDevice = !!schedBaseUrl && !!schedApiKey;

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onFetch = () => {
    fetchMutation.mutate(undefined, {onSuccess: () => openPath(AppPaths.adminLocationsSchedVerify())});
  };

  const onRelay = () => {
    if (!schedApiKey) {
      return;
    }
    relayMutation.mutate(
      {baseUrl: schedBaseUrl, apiKey: schedApiKey},
      {onSuccess: () => openPath(AppPaths.adminLocationsSchedVerify())},
    );
  };

  return (
    <AppView>
      <SchedApiKeyWarningView />
      <ScrollingContentView isStack={true}>
        <ListSubheader>Device Relay</ListSubheader>
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'locationSchedRelay-button'}
            buttonText={'Fetch From Sched via This Device'}
            onPress={onRelay}
            disabled={staging || !canRelayFromDevice}
            isLoading={relayMutation.isPending}
          />
          {!schedBaseUrl && <Text>Set the Sched base URL in Settings, Developer, Cruise Settings to use this.</Text>}
        </PaddedContentView>
        <ListSubheader>Server Update</ListSubheader>
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'locationSchedFetch-button'}
            buttonText={'Fetch From Sched'}
            buttonColor={theme.colors.twitarrNeutralButton}
            onPress={onFetch}
            disabled={staging}
            isLoading={fetchMutation.isPending}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
