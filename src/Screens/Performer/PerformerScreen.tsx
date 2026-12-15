import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerActionsMenu} from '#src/Components/Menus/Performer/PerformerActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {usePerformerQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {MaintenanceModeScreen} from '#src/Screens/Checkpoint/MaintenanceModeScreen';
import {PerformerScreenBase} from '#src/Screens/Performer/PerformerScreenBase';

type Props = StackScreenProps<MainStackParamList, typeof CommonStackComponents.performerScreen>;

export const PerformerScreen = (props: Props) => {
  return (
    <MaintenanceModeScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={`/performer/${props.route.params.id}`}>
        <PerformerScreenInner {...props} />
      </DisabledFeatureScreen>
    </MaintenanceModeScreen>
  );
};

const PerformerScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const {data, refetch, isFetching} = usePerformerQuery(route.params.id);
  const {currentUserID} = useSession();

  const getHeaderButtons = useCallback(() => {
    const eventID = route.params.eventID;
    return (
      <View>
        <MaterialHeaderButtons>
          {data && currentUserID === data?.user?.userID && (
            <Item
              title={'Edit'}
              iconName={AppIcons.edit}
              onPress={() => openPath(AppPaths.performerEdit(route.params.id, {eventID}))}
            />
          )}
          <PerformerActionsMenu performerData={data} performerID={route.params.id} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [route.params.eventID, route.params.id, data, currentUserID, openPath]);

  const onRefresh = async () => {
    await refetch();
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: getHeaderButtons,
    });
  }, [navigation, getHeaderButtons]);

  if (!data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return <PerformerScreenBase performerData={data} onRefresh={onRefresh} isFetching={isFetching} />;
};
