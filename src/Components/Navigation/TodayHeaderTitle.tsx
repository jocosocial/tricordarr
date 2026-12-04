import React from 'react';

import {SecretHeaderTitle} from '#src/Components/Navigation/SecretHeaderTitle';
import {useEasterEgg} from '#src/Hooks/Account/useEasterEgg';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * The Today screen's header title. Tapping it five times opens the Easter egg screen and turns the
 * Easter egg on for the current account, which swaps in the Easter egg header card.
 */
export const TodayHeaderTitle = () => {
  const navigation = useCommonStack();
  const {setEnableEasterEgg} = useEasterEgg();

  const onReveal = () => {
    setEnableEasterEgg(true);
    navigation.push(CommonStackComponents.easterEggScreen);
  };
  return <SecretHeaderTitle title={'Today'} onReveal={onReveal} triggerCount={5} />;
};
