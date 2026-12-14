import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {LfgForm} from '#src/Components/Forms/LfgForm';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {LfgEditParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';
import {FezEditScreenBase} from '#src/Screens/Fez/FezEditScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.lfgEditScreen>;

/**
 * The form for editing an LFG. Wraps the form in the route-params gate.
 */
export const LfgEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.lfgHelpScreen} allowed={true}>
      <RouteParamsScreen schema={LfgEditParamsSchema} urlPath={`/lfg/${props.route.params.fezID}/update`}>
        <DisabledFeatureScreen
          feature={SwiftarrFeature.friendlyfez}
          urlPath={`/lfg/${props.route.params.fezID}/update`}>
          <LfgEditScreenInner />
        </DisabledFeatureScreen>
      </RouteParamsScreen>
    </PreRegistrationScreen>
  );
};

/** The LFG edit form once its route params are known to be valid. */
const LfgEditScreenInner = () => {
  const params = useRouteParamsValue(LfgEditParamsSchema);
  return (
    <FezEditScreenBase
      fezID={params.fezID}
      intent={params.intent}
      helpScreen={CommonStackComponents.lfgHelpScreen}
      renderForm={({onSubmit, initialValues}) => (
        <LfgForm onSubmit={onSubmit} initialValues={initialValues} buttonText={'Save'} />
      )}
    />
  );
};
