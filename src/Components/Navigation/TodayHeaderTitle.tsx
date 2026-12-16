import React from 'react';

import {SecretHeaderTitle} from '#src/Components/Navigation/SecretHeaderTitle';
import {useEasterEgg} from '#src/Hooks/Account/useEasterEgg';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * The Today screen's header title. Tapping it five times opens the Easter egg screen and turns the
 * Easter egg on for the current account, which swaps in the Easter egg header card.
 */
export const TodayHeaderTitle = () => {
  const openPath = useOpenPath();
  const {setEnableEasterEgg} = useEasterEgg();

  const onReveal = () => {
    setEnableEasterEgg(true);
    openPath(AppPaths.easterEgg());
  };
  return <SecretHeaderTitle title={'Today'} onReveal={onReveal} triggerCount={5} />;
};
