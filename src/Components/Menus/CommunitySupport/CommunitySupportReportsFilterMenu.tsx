import React from 'react';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {FilterMenuAnchor} from '#src/Components/Menus/FilterMenuAnchor';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {useCommunitySupportFilter} from '#src/Context/Contexts/CommunitySupportFilterContext';
import {CommunitySupportReportStatus} from '#src/Enums/CommunitySupport';
import {useMenu} from '#src/Hooks/Menu/useMenu';

/**
 * Filter menu for the Community Support report list. Each status is a row that can be toggled on or
 * off; with none selected every report is shown. Picking a filter dismisses the menu; long-pressing the
 * anchor goes back to showing open reports.
 */
export const CommunitySupportReportsFilterMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {
    communitySupportStatuses,
    toggleCommunitySupportStatus,
    clearCommunitySupportFilters,
    anyCommunitySupportFilterActive,
  } = useCommunitySupportFilter();

  const menuAnchor = (
    <FilterMenuAnchor
      active={anyCommunitySupportFilterActive}
      onPress={openMenu}
      onLongPress={clearCommunitySupportFilters}
    />
  );

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {CommunitySupportReportStatus.all.map(status => (
        <SelectableMenuItem
          key={status}
          title={CommunitySupportReportStatus.getLabel(status)}
          selected={communitySupportStatuses.includes(status)}
          onPress={() => {
            toggleCommunitySupportStatus(status);
            closeMenu();
          }}
        />
      ))}
    </AppMenu>
  );
};
