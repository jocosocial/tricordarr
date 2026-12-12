import React from 'react';

import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';

/**
 * The Today screen's daily theme card. Renders nothing when today has no theme or the card is hidden, including in
 * pre-registration.
 */
export const TodayDailyThemeCard = () => {
  const shown = useTodayCardsShownContext()?.dailyTheme;

  if (!shown) {
    return null;
  }

  return <DailyThemeCard dailyTheme={shown.dailyTheme} onDismiss={shown.canDismiss ? shown.dismiss : undefined} />;
};
