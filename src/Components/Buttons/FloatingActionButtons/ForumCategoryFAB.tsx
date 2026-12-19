import * as React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CategoryData} from '#src/Structs/ControllerStructs';

interface ForumFABProps {
  category: CategoryData;
  showLabel?: boolean;
}

/**
 * The floating action button that starts a new thread in a forum category.
 */
export const ForumCategoryFAB = ({category, showLabel}: ForumFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.forumThreadCreate(category.categoryID))}
      label={'New Forum'}
      showLabel={showLabel}
      testID={'forumCreate-fab'}
    />
  );
};
