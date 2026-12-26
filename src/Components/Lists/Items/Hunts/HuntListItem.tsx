import React, {memo, useCallback} from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {HuntListItemData} from '#src/Structs/ControllerStructs';

interface HuntListItemProps {
  hunt: HuntListItemData;
}

/**
 * Row for a hunt in the puzzle hunt catalog. Matches the Swiftarr list, which shows title only. It opens the hunt, so
 * inside a group it ends in a chevron.
 */
const HuntListItemInternal = ({hunt}: HuntListItemProps) => {
  const openPath = useOpenPath();

  const onPress = useCallback(() => {
    openPath(AppPaths.hunt(hunt.huntID));
  }, [hunt.huntID, openPath]);

  return <NavigationListItem title={hunt.title} bold={true} onPress={onPress} />;
};

export const HuntListItem = memo(HuntListItemInternal);
