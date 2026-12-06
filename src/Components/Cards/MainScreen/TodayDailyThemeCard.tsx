import React from 'react';

import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {useDailyTheme} from '#src/Hooks/UI/useDailyTheme';

/**
 * Today's theme, if it has one and the card is shown. Only rendered outside pre-registration, where themes load.
 */
const TodayDailyThemeCardInner = () => {
  const dailyTheme = useDailyTheme();
  const {visible, canDismiss, dismiss} = useTodayCard('dailyTheme');

  if (!dailyTheme || !visible) {
    return null;
  }

  return <DailyThemeCard dailyTheme={dailyTheme} onDismiss={canDismiss ? dismiss : undefined} />;
};

/**
 * The Today screen's daily theme card. Renders nothing, and loads no theme, in pre-registration.
 */
export const TodayDailyThemeCard = () => {
  const {preRegistrationMode} = usePreRegistration();

  if (preRegistrationMode) {
    return null;
  }

  return <TodayDailyThemeCardInner />;
};
