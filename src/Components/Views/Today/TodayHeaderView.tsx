import React from 'react';

import {EasterEggHeaderCard} from '#src/Components/Cards/MainScreen/EasterEggHeaderCard';
import {HeaderCard} from '#src/Components/Cards/MainScreen/HeaderCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useEasterEgg} from '#src/Hooks/Account/useEasterEgg';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';

/**
 * The Today screen's date and picture card. It has no X on the card; it is hidden from Today Settings. Hiding it leaves
 * the first card below it to carry the top padding.
 */
export const TodayHeaderView = () => {
  const {enableEasterEgg} = useEasterEgg();
  const {visible} = useTodayCard('header');

  if (!visible) {
    return null;
  }

  return (
    <PaddedContentView padTop={true}>{enableEasterEgg ? <EasterEggHeaderCard /> : <HeaderCard />}</PaddedContentView>
  );
};
