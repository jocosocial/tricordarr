import type {PropsWithChildren} from 'react';

import {AppView} from '#src/Components/Views/AppView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useMenuContentBaseUrl} from '#src/Hooks/Server/useMenuContentBaseUrl';
import {DiningDisclaimerScreen} from '#src/Screens/Checkpoint/DiningDisclaimerScreen';
import {ExperimentsScreen} from '#src/Screens/Checkpoint/ExperimentsScreen';

const NOT_AVAILABLE_MESSAGE = 'Dining menus are not available on this server.';

/**
 * Experiments-only, disclaimer-accepted wrapper used by the dining menus screens, which also requires the server to
 * provide a menu content base URL. The menus come from Holland America, not Swiftarr, so there is no login,
 * pre-registration or maintenance checkpoint.
 */
export const DiningFeatureScreen = ({children}: PropsWithChildren) => {
  return (
    <ExperimentsScreen>
      <MenuContentGate>
        <DiningDisclaimerScreen>{children}</DiningDisclaimerScreen>
      </MenuContentGate>
    </ExperimentsScreen>
  );
};

/**
 * Shows its children only when the server provides a menu content base URL; otherwise the feature is treated as
 * disabled.
 */
const MenuContentGate = ({children}: PropsWithChildren) => {
  const {baseUrl, isLoading, refetch} = useMenuContentBaseUrl();
  const {refreshing, onRefresh} = useRefresh({
    refresh: async () => {
      await refetch();
    },
  });
  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }
  if (!baseUrl) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} message={NOT_AVAILABLE_MESSAGE} />;
  }
  return children;
};
