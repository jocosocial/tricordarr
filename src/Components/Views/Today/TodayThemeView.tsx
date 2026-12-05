import React from 'react';

import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {useDailyTheme} from '#src/Hooks/UI/useDailyTheme';

const TodayThemeViewInner = () => {
  const dailyTheme = useDailyTheme();
  const {visible, canDismiss, dismiss} = useTodayCard('dailyTheme');

  if (!dailyTheme || !visible) {
    return <></>;
  }
  return (
    <PaddedContentView>
      <DailyThemeCard dailyTheme={dailyTheme} onDismiss={canDismiss ? dismiss : undefined} />
    </PaddedContentView>
  );
};

export const TodayThemeView = () => {
  const {preRegistrationMode} = usePreRegistration();

  if (preRegistrationMode) {
    return <></>;
  }

  return <TodayThemeViewInner />;
};
