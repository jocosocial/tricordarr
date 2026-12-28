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
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PerformerScreenBase} from '#src/Screens/Performer/PerformerScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerScreen>;

export const PerformerScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.performers} urlPath={`/performer/${props.route.params.id}`}>
      <PerformerScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const PerformerScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const {data, refetch} = usePerformerQuery(route.params.id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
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

  return <PerformerScreenBase performerData={data} onRefresh={onRefresh} refreshing={refreshing} />;
};
