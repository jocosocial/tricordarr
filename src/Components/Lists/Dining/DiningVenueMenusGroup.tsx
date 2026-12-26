import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getMenuPdfPath, type HalVenueMenus} from '#src/Libraries/Dining/HalMenus';

interface DiningVenueMenusGroupProps {
  venue: HalVenueMenus;
  /** Heading above the menus. Left out where the screen's title already names the venue. */
  title?: string;
}

/**
 * One venue's menus as a group of rows, each opening the menu in the app. A menu without a file is shown faded and
 * can't be opened. In a list pane the row of the menu open beside it is highlighted. Renders nothing for a venue
 * without menus, so no empty box is drawn.
 */
export const DiningVenueMenusGroup = ({venue, title}: DiningVenueMenusGroupProps) => {
  if (venue.menus.length === 0) {
    return null;
  }
  return (
    <RowGroup title={title}>
      {venue.menus.map(menu => (
        <NavigationListItem
          key={menu.id}
          title={menu.name}
          description={menu.data.meal}
          disabled={getMenuPdfPath(menu) === undefined}
          navPath={AppPaths.diningMenu(menu.id)}
        />
      ))}
    </RowGroup>
  );
};
