import React from 'react';

import {EasterEggHeaderCard} from '#src/Components/Cards/MainScreen/EasterEggHeaderCard';
import {HeaderCard} from '#src/Components/Cards/MainScreen/HeaderCard';
import {useEasterEgg} from '#src/Hooks/Account/useEasterEgg';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';

/**
 * The Today screen's date and picture card. It has no X on the card; it is hidden from Today Settings.
 */
export const TodayHeaderCard = () => {
  const {enableEasterEgg} = useEasterEgg();
  const {visible} = useTodayCard('header');

  if (!visible) {
    return null;
  }

  return enableEasterEgg ? <EasterEggHeaderCard /> : <HeaderCard />;
};
