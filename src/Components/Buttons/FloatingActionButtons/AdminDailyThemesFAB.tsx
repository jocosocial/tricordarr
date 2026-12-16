import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Expanding FAB on the Daily Themes admin screen for creating a theme or loading themes from the schedule.
 */
export const AdminDailyThemesFAB = () => {
  const openPath = useOpenPath();

  const actions = [
    FabGroupAction({
      icon: AppIcons.new,
      label: 'New Theme',
      onPress: () => openPath(AppPaths.adminDailyThemeCreate()),
      testID: 'themeCreate-fab',
    }),
    FabGroupAction({
      icon: AppIcons.schedImport,
      label: 'Load From Schedule',
      onPress: () => openPath(AppPaths.adminDailyThemeSchedule()),
      testID: 'themeSchedule-fab',
    }),
  ];

  return (
    <BaseFABGroup actions={actions} openLabel={'Daily Themes'} icon={AppIcons.dailyTheme} testID={'dailyThemes-fab'} />
  );
};
