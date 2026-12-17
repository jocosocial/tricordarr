import type {StackScreenProps} from '@react-navigation/stack';
import React, {useMemo} from 'react';
import {Divider} from 'react-native-paper';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ListItem} from '#src/Components/Lists/ListItem';
import {DiningScreenActionsMenu} from '#src/Components/Menus/Main/DiningScreenActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useHalNetworkHeader} from '#src/Hooks/Server/useHalNetworkHeader';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getMenuPdfPath, groupMenusByVenue} from '#src/Libraries/Dining/HalMenus';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHalMenusQuery} from '#src/Queries/Dining/DiningQueries';
import {DiningFeatureScreen} from '#src/Screens/Checkpoint/DiningFeatureScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.diningVenueScreen>;

const NO_MENUS_MESSAGE = 'There are no menus for this venue.';

const actionsMenu = <DiningScreenActionsMenu />;

/**
 * The menus of one Holland America venue for the cruise's ship, each opening in the app. The venue comes from the same
 * menu list as the venue list, so it is cached when arriving from there. Behind the dining checkpoints.
 */
export const DiningVenueScreen = (props: Props) => (
  <DiningFeatureScreen>
    <DiningVenueScreenInner {...props} />
  </DiningFeatureScreen>
);

const DiningVenueScreenInner = ({route}: Props) => {
  const {venueKey} = route.params;
  const openPath = useOpenPath();
  const {data, isLoading, isError, refresh} = useHalMenusQuery();
  useHalNetworkHeader(actionsMenu);
  const {refreshing, onRefresh} = useRefresh({refresh});
  const venue = useMemo(
    () => groupMenusByVenue(data?.results ?? []).find(candidate => candidate.key === venueKey),
    [data, venueKey],
  );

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

  if (!venue) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} message={NO_MENUS_MESSAGE} />;
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListTitleView title={venue.name} />
        {venue.menus.map(menu => {
          const hasPdf = getMenuPdfPath(menu) !== undefined;
          return (
            <React.Fragment key={menu.id}>
              <ListItem
                title={menu.name}
                description={menu.data.meal}
                disabled={!hasPdf}
                onPress={hasPdf ? () => openPath(AppPaths.diningMenu(menu.id)) : undefined}
              />
              <Divider bold={true} />
            </React.Fragment>
          );
        })}
      </ScrollingContentView>
    </AppView>
  );
};
