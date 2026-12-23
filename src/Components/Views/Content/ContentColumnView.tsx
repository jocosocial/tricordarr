import React, {type PropsWithChildren, useMemo} from 'react';
import {View} from 'react-native';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useFormFactor, useIsWithinSheet} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';
import {usePane} from '#src/Navigation/Split/Panes';

interface ContentColumnViewProps {
  width?: 'reading' | 'wide';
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
  const isWithinSheet = useIsWithinSheet();
  const pane = usePane();

  const apply = shouldApplyContentColumn({
    widthClass,
    isWithinContentColumn,
    isWithinSheet,
    isWithinSplitView: pane === 'list',
    disabled: false,
  });
  const style = useMemo(
    () => (width === 'wide' ? commonStyles.scrollContentColumnWide : commonStyles.scrollContentColumn),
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
