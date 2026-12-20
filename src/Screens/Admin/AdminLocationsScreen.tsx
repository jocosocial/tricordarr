import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect} from 'react';
import {Divider, Text} from 'react-native-paper';

import {AdminLocationsFAB} from '#src/Components/Buttons/FloatingActionButtons/AdminLocationsFAB';
import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {LocationListItem} from '#src/Components/Lists/Items/Admin/LocationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAdminLocationsQuery} from '#src/Queries/Admin/LocationQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminLocationsScreen>;

export const AdminLocationsScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminLocationsScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

/**
 * Every location, hidden ones included. Tapping one edits it; the floating button adds one or syncs the
 * venue list with Sched.
 */
const AdminLocationsScreenInner = ({navigation}: Props) => {
  const {data, refetch, isLoading} = useAdminLocationsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminLocationsHelp());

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
          <ListSubheader>Locations</ListSubheader>
        </ListSection>
        {!data?.length && (
          <PaddedContentView padTop={true}>
            <Text>No locations.</Text>
          </PaddedContentView>
        )}
        {data?.map((location, index) => (
          <React.Fragment key={location.locationID}>
            {index > 0 && <Divider />}
            <LocationListItem location={location} />
          </React.Fragment>
        ))}
      </ScrollingContentView>
      <AdminLocationsFAB />
    </AppView>
  );
};
