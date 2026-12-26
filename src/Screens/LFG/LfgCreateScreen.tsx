import React from 'react';

import {FezOutboxEditGate} from '#src/Components/Views/Static/FezOutboxEditGate';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {LfgCreateParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {LfgCreateScreenBase} from '#src/Screens/LFG/LfgCreateScreenBase';

/**
 * The form for creating an LFG, prefilled with a cruise day or from an unsent LFG in the outbox.
 */
export const LfgCreateScreen = () => {
  const params = useRouteParamsValue(LfgCreateParamsSchema);
  return (
    <PreRegistrationScreen helpPath={AppPaths.lfgCreateHelp()} allowed={true}>
      <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={'/lfg/create'}>
        {params.outboxID ? (
          <FezOutboxEditGate outboxID={params.outboxID}>
            {item => <LfgCreateScreenBase outboxItem={item} />}
          </FezOutboxEditGate>
        ) : (
          <LfgCreateScreenBase cruiseDay={params.cruiseDay} />
        )}
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
