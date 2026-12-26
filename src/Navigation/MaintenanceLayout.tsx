import type {ParamListBase, RouteProp} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';
import React, {type ReactElement, useEffect} from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {MaintenanceModeView} from '#src/Components/Views/Static/MaintenanceModeView';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useMaintenanceBlocked} from '#src/Hooks/Server/useMaintenanceBlocked';
import type {RouteSpec} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import {usePane} from '#src/Navigation/Split/Panes';

interface MaintenanceLayoutProps {
  route: RouteProp<ParamListBase>;
  navigation: StackNavigationProp<ParamListBase>;
  children: ReactElement;
}

/**
 * What a screen shows instead of itself while maintenance mode keeps the user out. The screen's header buttons go with
 * it, so this puts back the drawer button of a tab's first screen. Beside a list it is blank, because the list's pane has
 * the card.
 */
const MaintenanceScreen = ({route, navigation}: Omit<MaintenanceLayoutProps, 'children'>) => {
  const {getLeftMainHeaderButtons} = useDrawer();
  const pane = usePane();
  const spec: RouteSpec | undefined = ROUTES[route.name as keyof typeof ROUTES];
  const isTabRoot = spec?.place.kind === 'tabRoot' && navigation.getState().routes[0]?.key === route.key;

  // React Navigation clears what the hidden screen set as it unmounts, in a passive effect. This has to come after that.
  useEffect(() => {
    if (isTabRoot) {
      navigation.setOptions({headerLeft: getLeftMainHeaderButtons});
    }
  }, [getLeftMainHeaderButtons, isTabRoot, navigation]);

  return pane === 'detail' ? <AppView /> : <MaintenanceModeView />;
};

const MaintenanceLayout = ({route, navigation, children}: MaintenanceLayoutProps) => {
  const blocked = useMaintenanceBlocked();
  const spec: RouteSpec | undefined = ROUTES[route.name as keyof typeof ROUTES];
  if (blocked && !spec?.opensInMaintenance) {
    return <MaintenanceScreen route={route} navigation={navigation} />;
  }
  return children;
};

/**
 * The `screenLayout` of every stack inside the tabs. While the server refuses the user, it replaces each screen with the
 * maintenance card, except those the route table marks `opensInMaintenance`.
 */
export const renderMaintenanceLayout = (props: MaintenanceLayoutProps) => <MaintenanceLayout {...props} />;
