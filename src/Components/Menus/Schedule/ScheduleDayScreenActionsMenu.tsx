import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ReloadMenuItem} from '#src/Components/Menus/Items/ReloadMenuItem';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface ScheduleDayScreenActionsMenuProps {
  onRefresh?: () => void;
  /** Path of the help screen to open. Defaults to schedule help; the day planner passes its own. */
  helpPath?: string;
  /** Shows the Subscribe item that opens the Day Planner calendar subscription screen. */
  showSubscribe?: boolean;
}
export const ScheduleDayScreenActionsMenu = ({
  onRefresh,
  helpPath = AppPaths.scheduleHelp(),
  showSubscribe = false,
}: ScheduleDayScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();
  const {oobeCompleted} = useOobe();

  const menuAnchor = <Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {onRefresh && <ReloadMenuItem closeMenu={closeMenu} onReload={onRefresh} />}
      <Menu.Item
        title={'Import'}
        leadingIcon={AppIcons.schedImport}
        onPress={() => openPath(AppPaths.scheduleImport())}
      />
      <Menu.Item
        title={'Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => openPath(AppPaths.eventSettings())}
        disabled={!oobeCompleted}
      />
      {showSubscribe && (
        <Menu.Item
          title={'Subscribe'}
          leadingIcon={AppIcons.calendarSync}
          onPress={() => openPath(AppPaths.scheduleDayPlannerSubscribe())}
        />
      )}
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={() => openPath(helpPath)} />
    </AppMenu>
  );
};
