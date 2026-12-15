import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ReloadMenuItem} from '#src/Components/Menus/Items/ReloadMenuItem';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleStackNavigation} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';

type ScheduleHelpScreen =
  typeof CommonStackComponents.scheduleHelpScreen | typeof CommonStackComponents.scheduleDayPlannerHelpScreen;

interface ScheduleDayScreenActionsMenuProps {
  onRefresh?: () => void;
  /** Help screen to open. Defaults to schedule help; day planner passes scheduleDayPlannerHelpScreen. */
  helpScreen?: ScheduleHelpScreen;
}
export const ScheduleDayScreenActionsMenu = ({
  onRefresh,
  helpScreen = CommonStackComponents.scheduleHelpScreen,
}: ScheduleDayScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useScheduleStackNavigation();
  const {oobeCompleted} = useOobe();

  const menuAnchor = <Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {onRefresh && <ReloadMenuItem closeMenu={closeMenu} onReload={onRefresh} />}
      <Menu.Item
        title={'Import'}
        leadingIcon={AppIcons.schedImport}
        onPress={() => navigation.push(CommonStackComponents.scheduleImportScreen)}
      />
      <Menu.Item
        title={'Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => navigation.push(CommonStackComponents.eventSettingsScreen)}
        disabled={!oobeCompleted}
      />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => navigation.push(helpScreen)} />
    </AppMenu>
  );
};
