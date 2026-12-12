import React from 'react';

import {AppUpdateCard} from '#src/Components/Cards/MainScreen/AppUpdateCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';

/**
 * The Today screen's app update notice. Renders nothing unless the server reports a newer app version than this one.
 */
export const TodayAppUpdateCard = () => {
  const shown = useTodayCardsShownContext()?.appUpdate;

  if (!shown) {
    return null;
  }

  return <AppUpdateCard latestVersion={shown.latestVersion} currentVersion={shown.currentVersion} />;
};
