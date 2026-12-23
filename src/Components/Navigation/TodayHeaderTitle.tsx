import React from 'react';

import {SecretHeaderTitle} from '#src/Components/Navigation/SecretHeaderTitle';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * The Today screen's header title. Tapping it five times opens the Easter egg screen.
 */
export const TodayHeaderTitle = () => {
  const openPath = useOpenPath();

  const onReveal = () => {
    openPath(AppPaths.easterEgg());
  };
  return <SecretHeaderTitle title={'Today'} onReveal={onReveal} triggerCount={5} />;
};
