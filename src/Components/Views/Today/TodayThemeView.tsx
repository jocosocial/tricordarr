import React from 'react';

import {DismissibleCard} from '#src/Components/Buttons/DismissibleCard';
import {DailyThemeCard} from '#src/Components/Cards/MainScreen/DailyThemeCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {useDailyTheme} from '#src/Hooks/UI/useDailyTheme';

const TodayThemeViewInner = () => {
  const dailyTheme = useDailyTheme();
  const {commonStyles} = useStyles();
  const {visible, canDismiss, dismiss} = useTodayCard('dailyTheme');

  if (!dailyTheme || !visible) {
    return <></>;
  }
  return (
    <PaddedContentView>
      <DismissibleCard
        canDismiss={canDismiss}
        onDismiss={dismiss}
        testID={'todayDailyThemeCardDismiss'}
        iconColor={commonStyles.onTwitarrButton.color}>
        <DailyThemeCard dailyTheme={dailyTheme} />
      </DismissibleCard>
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
