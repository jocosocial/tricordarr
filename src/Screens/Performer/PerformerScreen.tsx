import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';

import {PerformerHeaderButtons} from '#src/Components/Buttons/HeaderButtons/PerformerHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRefresh} from '#src/Hooks/List/useRefresh';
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
  const {data, refetch} = usePerformerQuery(route.params.id);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});

  const {id, eventID} = route.params;

  const getHeaderButtons = useCallback(
    () => <PerformerHeaderButtons performerData={data} performerID={id} eventID={eventID} />,
    [data, id, eventID],
  );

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
