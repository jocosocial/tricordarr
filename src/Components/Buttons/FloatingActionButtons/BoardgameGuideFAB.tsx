import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface BoardgameGuideFABProps {
  showLabel?: boolean;
}

export const BoardgameGuideFAB = (props: BoardgameGuideFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.boardgameRecommend())}
      label={'Game Guide'}
      showLabel={props.showLabel}
      icon={AppIcons.games}
      testID={'boardgameGuide-fab'}
    />
  );
};
