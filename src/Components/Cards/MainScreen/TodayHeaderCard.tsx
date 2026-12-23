import React from 'react';

import {HeaderCard} from '#src/Components/Cards/MainScreen/HeaderCard';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';

/**
 * The Today screen's date and picture card. It has no X on the card; it is hidden from Today Settings.
 */
export const TodayHeaderCard = () => {
  const {visible} = useTodayCard('header');

  if (!visible) {
    return null;
  }

  return <HeaderCard />;
};
