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
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHuntsQuery} from '#src/Queries/Admin/HuntQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntManageScreen>;

/**
 * Lists every hunt for editing. Reached from the drawer's Special Roles section, not Server Admin:
 * the access checkpoint matches Swiftarr, which opened the hunt admin endpoints to the Hunt Manager
 * role as well as TwitarrTeam and above. Everyone else would get a 403.
 */
export const HuntManageScreen = (props: Props) => {
  const {hasHuntManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasHuntManager || hasTwitarrTeam}>
        <DisabledFeatureScreen feature={SwiftarrFeature.hunts} onlyWhenOffForAll={true}>
          <HuntManageScreenInner {...props} />
        </DisabledFeatureScreen>
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const HuntManageScreenInner = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {data, refetch, isLoading} = useHuntsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useAdminHeaderButtons(AppPaths.huntManageHelp());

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
          <ListSubheader>Puzzle Hunts</ListSubheader>
        </ListSection>
        {!data?.hunts.length && (
          <PaddedContentView padTop={true}>
            <Text>No hunts.</Text>
          </PaddedContentView>
        )}
        {data?.hunts.map(hunt => (
          <DataFieldListItem
            key={hunt.huntID}
            title={hunt.title}
            description={hunt.description}
            onPress={() => openPath(AppPaths.huntEdit(hunt.huntID))}
          />
        ))}
      </ScrollingContentView>
      <BaseFAB testID={'huntCreate-fab'} label={'New Hunt'} onPress={() => openPath(AppPaths.huntCreate())} />
    </AppView>
  );
};
