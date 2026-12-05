import React from 'react';

import {DismissibleCard} from '#src/Components/Buttons/DismissibleCard';
import {TodayPreRegistrationCard} from '#src/Components/Cards/MainScreen/TodayPreRegistrationCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';

export const TodayPreRegistrationView = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {commonStyles} = useStyles();
  const {visible, canDismiss, dismiss} = useTodayCard('preRegistration');

  if (!preRegistrationMode || !visible) {
    return <></>;
  }

  return (
    <PaddedContentView>
      <DismissibleCard
        canDismiss={canDismiss}
        onDismiss={dismiss}
        testID={'todayPreRegistrationCardDismiss'}
        iconColor={commonStyles.onTwitarrButton.color}>
        <TodayPreRegistrationCard />
      </DismissibleCard>
    </PaddedContentView>
  );
};
