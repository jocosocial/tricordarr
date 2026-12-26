import React from 'react';

import {HeaderCard} from '#src/Components/Cards/MainScreen/HeaderCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';

/**
 * The Today screen's date and picture card. It has no X on the card; it is hidden from Today Settings.
 */
export const TodayHeaderCard = () => {
  const shown = useTodayCardsShownContext()?.header;

  if (!shown) {
    return null;
  }

  return <HeaderCard />;
};
