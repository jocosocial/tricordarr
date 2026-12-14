import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {ClientAppPlatformHelpers} from '#src/Helpers/Enums/ClientAppPlatformHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useClientAppsQuery} from '#src/Queries/Admin/ClientAppQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.adminClientAppsScreen>;

export const AdminClientAppsScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminClientAppsScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * The list of suggested client apps that feeds the website's Client Apps page and printed posters. Tapping an app
 * opens it for editing.
 */
const AdminClientAppsScreenInner = ({navigation}: Props) => {
  const {data, refetch, isLoading} = useClientAppsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.adminClientAppsHelpScreen);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListSection>
          <ListSubheader>Client Apps</ListSubheader>
        </ListSection>
        {!data?.length && (
          <PaddedContentView padTop={true}>
            <Text>No client apps.</Text>
          </PaddedContentView>
        )}
        {data?.map(app => (
          <DataFieldListItem
            key={app.clientAppID}
            title={app.name}
            description={`${app.developer} · ${app.platforms.map(ClientAppPlatformHelpers.getLabel).join(', ')}`}
            onPress={() =>
              navigation.push(CommonStackComponents.adminClientAppEditScreen, {clientAppID: app.clientAppID})
            }
          />
        ))}
      </ScrollingContentView>
      <BaseFAB
        testID={'clientAppCreate-fab'}
        label={'New App'}
        onPress={() => navigation.push(CommonStackComponents.adminClientAppEditScreen, {})}
      />
    </AppView>
  );
};
