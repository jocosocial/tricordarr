import React, {memo, useCallback} from 'react';

import {ListItem} from '#src/Components/Lists/ListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {HuntListItemData} from '#src/Structs/ControllerStructs';

interface HuntListItemProps {
  hunt: HuntListItemData;
}

/**
 * Row for a hunt in the puzzle hunt catalog. Matches the Swiftarr list, which shows title only.
 */
const HuntListItemInternal = ({hunt}: HuntListItemProps) => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();

  const onPress = useCallback(() => {
    openPath(AppPaths.hunt(hunt.huntID));
  }, [hunt.huntID, openPath]);

  return <ListItem title={hunt.title} titleStyle={commonStyles.bold} onPress={onPress} />;
};

export const HuntListItem = memo(HuntListItemInternal);
