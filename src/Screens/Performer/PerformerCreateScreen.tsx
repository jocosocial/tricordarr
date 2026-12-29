import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {PerformerSelfCreateForm} from '#src/Components/Forms/Performer/PerformerSelfCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerCreateScreen>;

export const PerformerCreateScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen
      feature={SwiftarrFeature.performers}
      urlPath={
        props.route.params.eventID
          ? `/performer/shadow/addtoevent/${props.route.params.eventID}`
          : '/performer/shadow/self'
      }>
      <PerformerCreateScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const PerformerCreateScreenInner = ({route, navigation}: Props) => {
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PerformerSelfCreateForm eventID={route.params.eventID} onCreated={() => navigation.goBack()} />
      </ScrollingContentView>
    </AppView>
  );
};
