import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Expanding FAB on the Locations admin screen for adding a location or syncing the list with Sched.
 */
export const AdminLocationsFAB = () => {
  const openPath = useOpenPath();

  const actions = [
    FabGroupAction({
      icon: AppIcons.new,
      label: 'New Location',
      onPress: () => openPath(AppPaths.adminLocationCreate()),
      testID: 'locationCreate-fab',
    }),
    FabGroupAction({
      icon: AppIcons.schedImport,
      label: 'Sync with Sched',
      onPress: () => openPath(AppPaths.adminLocationsSchedVerify()),
      testID: 'locationSchedSync-fab',
    }),
  ];

  return <BaseFABGroup actions={actions} openLabel={'Locations'} icon={AppIcons.map} testID={'locations-fab'} />;
};
