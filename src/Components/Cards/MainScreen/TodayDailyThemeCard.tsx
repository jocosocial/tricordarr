import React from 'react';

import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {useTodayDailyThemeCardShown} from '#src/Hooks/Account/useTodayCardShown';

/**
 * The Today screen's daily theme card. Renders nothing when today has no theme or the card is hidden, including in
 * pre-registration.
 */
export const TodayDailyThemeCard = () => {
  const shown = useTodayDailyThemeCardShown();

  if (!shown) {
    return null;
  }

  return <DailyThemeCard dailyTheme={shown.dailyTheme} onDismiss={shown.canDismiss ? shown.dismiss : undefined} />;
};
