import React, {memo, useCallback} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {LocationData} from '#src/Structs/ControllerStructs';

interface LocationListItemProps {
  location: LocationData;
}

/**
 * Row for a location: its name, then its address with "Hidden" and "Sched" markers where they apply. Tapping
 * opens it for editing.
 */
const LocationListItemInternal = ({location}: LocationListItemProps) => {
  const openPath = useOpenPath();
  const onPress = useCallback(() => openPath(AppPaths.adminLocationEdit(location.locationID)), [openPath, location]);
  const description = [
    location.address,
    location.isHidden ? 'Hidden' : undefined,
    location.schedID ? 'Sched' : 'Custom',
  ]
    .filter(Boolean)
    .join(' · ');
  const getLeft = useCallback(
    () => <AppIcon icon={location.isHidden ? AppIcons.hide : AppIcons.map} />,
    [location.isHidden],
  );

  return <DataFieldListItem title={location.name} description={description} left={getLeft} onPress={onPress} />;
};

/**
 * Memoized row for a location, so list re-renders only touch rows that changed.
 */
export const LocationListItem = memo(LocationListItemInternal);
