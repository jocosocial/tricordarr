import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {LfgForm} from '#src/Components/Forms/LfgForm';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {LfgEditParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
    <PreRegistrationScreen helpPath={AppPaths.lfgHelp()} allowed={true}>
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
      helpPath={AppPaths.lfgHelp()}
      renderForm={({fez, onSubmit, initialValues}) => (
        <LfgForm
          onSubmit={onSubmit}
          initialValues={initialValues}
          buttonText={'Save'}
          startTimeZoneID={fez.timeZoneID}
        />
      )}
    />
  );
};
