import React, {type PropsWithChildren, useMemo} from 'react';
import {View} from 'react-native';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useFormFactor, useIsWithinContainer} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {ContentColumnWidth} from '#src/Hooks/Layout/useColumnWidth';
import {shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';

interface ContentColumnViewProps {
  width?: Exclude<ContentColumnWidth, 'full'>;
}

const withinColumn = {isWithinContentColumn: true};

/**
 * Standalone centered, width-capped column for places `AppView` cannot reach: inside a KeyboardAvoidingView,
 * list headers, modal content. It sizes to its content (no flex), so a composer inside it stays pinned where it was. It renders as a plain View when it would not cap: on phones, or inside
 * anything that has already capped the width (a capped AppView, another ContentColumnView).
 */
export const ContentColumnView = ({children, width = 'reading'}: PropsWithChildren<ContentColumnViewProps>) => {
  const {commonStyles} = useStyles();
  const {widthClass} = useFormFactor();
  const {isWithinContentColumn} = useContentColumn();
  const isWithinSheet = useIsWithinContainer();

  const apply = shouldApplyContentColumn({
    widthClass,
    isWithinContentColumn,
    isWithinSheet,
    isWithinSplitView: false,
    disabled: false,
  });
  const style = useMemo(
    () =>
      ({
        reading: commonStyles.scrollContentColumn,
        wide: commonStyles.scrollContentColumnWide,
        document: commonStyles.scrollContentColumnDocument,
      })[width],
    [commonStyles, width],
  );

  if (!apply) {
    return <View>{children}</View>;
  }

  return (
    <ContentColumnContext.Provider value={withinColumn}>
      <View style={style}>{children}</View>
    </ContentColumnContext.Provider>
  );
};
