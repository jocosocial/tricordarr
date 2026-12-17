import React, {useMemo} from 'react';
import {Divider} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {DiningScreenActionsMenu} from '#src/Components/Menus/Main/DiningScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useHalNetworkHeader} from '#src/Hooks/Server/useHalNetworkHeader';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {AppPaths} from '#src/Libraries/AppPaths';
import {groupMenusByVenue} from '#src/Libraries/Dining/HalMenus';
import {useHalMenusQuery} from '#src/Queries/Dining/DiningQueries';
import {DiningFeatureScreen} from '#src/Screens/Checkpoint/DiningFeatureScreen';

const NO_SHIP_MESSAGE = 'Dining menus are not available for this ship.';

const actionsMenu = <DiningScreenActionsMenu />;

/**
 * The venues that have Holland America menus for the cruise's ship, by name. Each opens the venue's menus. Behind the
 * dining checkpoints.
 */
export const DiningMenusScreen = () => (
  <DiningFeatureScreen>
    <DiningMenusScreenInner />
  </DiningFeatureScreen>
);

const DiningMenusScreenInner = () => {
  const serverProfile = useServerProfile();
  const {data, isLoading, isError, navigatorShipCode, refresh} = useHalMenusQuery();
  useHalNetworkHeader(actionsMenu);
  const {refreshing, onRefresh} = useRefresh({refresh});
  const venues = useMemo(() => groupMenusByVenue(data?.results ?? []), [data]);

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

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListTitleView title={ShipCodeHelpers.getLabel(serverProfile.shipCode)} />
        {venues.map(venue => (
          <React.Fragment key={venue.pathRef}>
            <NavigationListItem
              title={venue.name}
              description={venue.menus.length === 1 ? '1 menu' : `${venue.menus.length} menus`}
              navPath={AppPaths.diningVenue(venue.key)}
            />
            <Divider bold={true} />
          </React.Fragment>
        ))}
      </ScrollingContentView>
    </AppView>
  );
};
