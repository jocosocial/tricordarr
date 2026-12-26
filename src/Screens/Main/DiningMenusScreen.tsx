import React, {useMemo} from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DiningVenueMenusGroup} from '#src/Components/Lists/Dining/DiningVenueMenusGroup';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {DiningScreenActionsMenu} from '#src/Components/Menus/Main/DiningScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useDiningHeader} from '#src/Hooks/UI/useDiningHeader';
import {AppPaths} from '#src/Libraries/AppPaths';
import {groupMenusByVenue} from '#src/Libraries/Dining/HalMenus';
import {useEmptyListPane, usePane} from '#src/Navigation/Split/Panes';
import {useHalMenusQuery} from '#src/Queries/Dining/DiningQueries';
import {DiningFeatureScreen} from '#src/Screens/Checkpoint/DiningFeatureScreen';

const NO_SHIP_MESSAGE = 'Dining menus are not available for this ship.';
const NO_MENUS_MESSAGE = 'There are no menus for this ship yet.';

const actionsMenu = <DiningScreenActionsMenu />;

/**
 * The venues that have Holland America menus for the cruise's ship, by name. Each opens the venue's menus. In the list
 * pane of a split view it shows every venue's menus under the venue's name instead, so a menu opens beside the list in
 * one tap. Behind the dining checkpoints.
 */
export const DiningMenusScreen = () => (
  <DiningFeatureScreen>
    <DiningMenusScreenInner />
  </DiningFeatureScreen>
);

const DiningMenusScreenInner = () => {
  const serverProfile = useServerProfile();
  const {data, isLoading, isError, navigatorShipCode, refresh} = useHalMenusQuery();
  useDiningHeader(actionsMenu);
  const {refreshing, onRefresh} = useRefresh({refresh});
  const venues = useMemo(() => groupMenusByVenue(data?.results ?? []), [data]);
  const inListPane = usePane() === 'list';
  // Without a ship, after an error or with no menus there is nothing to pick, so the pane beside says nothing.
  useEmptyListPane(!isLoading && venues.length === 0);

  if (!navigatorShipCode) {
    return <ErrorView refreshing={false} onRefresh={onRefresh} message={NO_SHIP_MESSAGE} />;
  }

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (isError || !data) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} />;
  }

  if (venues.length === 0) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} message={NO_MENUS_MESSAGE} />;
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListTitleView title={ShipCodeHelpers.getLabel(serverProfile.shipCode)} />
        {inListPane ? (
          venues.map(venue => <DiningVenueMenusGroup key={venue.pathRef} venue={venue} title={venue.name} />)
        ) : (
          <RowGroup>
            {venues.map(venue => (
              <NavigationListItem
                key={venue.pathRef}
                title={venue.name}
                description={venue.menus.length === 1 ? '1 menu' : `${venue.menus.length} menus`}
                navPath={AppPaths.diningVenue(venue.key)}
              />
            ))}
          </RowGroup>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
