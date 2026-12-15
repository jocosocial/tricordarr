import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {AppIcons} from '#src/Enums/Icons';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * Expanding FAB on the Daily Themes admin screen for creating a theme or loading themes from the schedule.
 */
export const AdminDailyThemesFAB = () => {
  const navigation = useCommonStack();

  const actions = [
    FabGroupAction({
      icon: AppIcons.new,
      label: 'New Theme',
      onPress: () => navigation.push(CommonStackComponents.adminDailyThemeEditScreen, {}),
      testID: 'themeCreate-fab',
    }),
    FabGroupAction({
      icon: AppIcons.schedImport,
      label: 'Load From Schedule',
      onPress: () => navigation.push(CommonStackComponents.adminDailyThemeScheduleScreen),
      testID: 'themeSchedule-fab',
    }),
  ];

  return (
    <BaseFABGroup actions={actions} openLabel={'Daily Themes'} icon={AppIcons.dailyTheme} testID={'dailyThemes-fab'} />
  );
};
