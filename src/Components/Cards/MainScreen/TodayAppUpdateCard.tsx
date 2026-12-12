import React from 'react';

import {AppUpdateCard} from '#src/Components/Cards/MainScreen/AppUpdateCard';
import {useTodayAppUpdateCardShown} from '#src/Hooks/Account/useTodayCardShown';

/**
 * The Today screen's app update notice. Renders nothing unless the server reports a newer app version than this one.
 */
export const TodayAppUpdateCard = () => {
  const shown = useTodayAppUpdateCardShown();

  if (!shown) {
    return null;
  }

  return <AppUpdateCard latestVersion={shown.latestVersion} currentVersion={shown.currentVersion} />;
};
