import React from 'react';

import {EasterEggHeaderCard} from '#src/Components/Cards/MainScreen/EasterEggHeaderCard';
import {HeaderCard} from '#src/Components/Cards/MainScreen/HeaderCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useEasterEgg} from '#src/Hooks/Account/useEasterEgg';

export const TodayHeaderView = () => {
  const {enableEasterEgg} = useEasterEgg();
  return (
    <PaddedContentView padTop={true}>{enableEasterEgg ? <EasterEggHeaderCard /> : <HeaderCard />}</PaddedContentView>
  );
};
