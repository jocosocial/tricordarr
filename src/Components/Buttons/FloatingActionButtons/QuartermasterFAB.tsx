import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import type {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface QuartermasterFABProps {
  /** Preselects this category on the create form. */
  category: QuartermasterCategory;
  showLabel?: boolean;
}

/**
 * Starts a new Quartermastarr item in the category currently being viewed.
 */
export const QuartermasterFAB = ({category, showLabel}: QuartermasterFABProps) => {
  const openPath = useOpenPath();
  return (
    <BaseFAB
      onPress={() => openPath(AppPaths.quartermasterCreate({category}))}
      label={'New Item'}
      showLabel={showLabel}
      testID={'quartermasterCreate-fab'}
    />
  );
};
