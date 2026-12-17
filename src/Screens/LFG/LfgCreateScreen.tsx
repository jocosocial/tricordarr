import React from 'react';

import {FezOutboxEditGate} from '#src/Components/Views/Static/FezOutboxEditGate';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useRouteParamsValue} from '#src/Hooks/UI/useRouteParams';
import {AppPaths} from '#src/Libraries/AppPaths';
import {LfgCreateParamsSchema} from '#src/Navigation/RouteParams/LfgRouteParams';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {LfgCreateScreenBase} from '#src/Screens/LFG/LfgCreateScreenBase';

/**
 * The form for creating an LFG, prefilled from the route params or from an unsent LFG in the outbox.
 */
export const LfgCreateScreen = () => {
  const params = useRouteParamsValue(LfgCreateParamsSchema);
  const {preRegistrationMode} = usePreRegistration();
  // Pre-registration users can't add other users.
  const initialUserIDs = preRegistrationMode ? undefined : params.initialUserIDs;
  return (
    <PreRegistrationScreen helpPath={AppPaths.lfgCreateHelp()} allowed={true}>
      <DisabledFeatureScreen feature={SwiftarrFeature.friendlyfez} urlPath={'/lfg/create'}>
        {params.outboxID ? (
          <FezOutboxEditGate outboxID={params.outboxID}>
            {item => <LfgCreateScreenBase outboxItem={item} />}
          </FezOutboxEditGate>
        ) : (
          <InitialUsersGate userIDs={initialUserIDs}>
            {initialUserHeaders => (
              <LfgCreateScreenBase
                cruiseDay={params.cruiseDay}
                initialUserHeaders={initialUserHeaders}
                title={params.title}
                info={params.info}
                fezType={params.fezType}
                maxCapacity={params.maxCapacity}
              />
            )}
          </InitialUsersGate>
        )}
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
