import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';
import {View} from 'react-native';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useFormFactor, useIsWithinContainer} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';

interface AppViewColumnProps {
  contentWidth: 'reading' | 'wide' | 'full';
}

/**
 * The content column `AppView` puts around a screen's children: centered and width-capped on medium
 * and expanded widths, full width on phones, for `contentWidth='full'`, or when something above has
 * already capped. Provides ContentColumnContext so nothing inside caps a second time.
 *
 * On medium and expanded widths it also draws hairline borders at the column edges.
 *
 * A scroll container inside can take the cap over (see ContentColumnContext.claimColumn). The wrapper View is
 * always rendered and only its style changes, from capped to full width, so nothing remounts.
 */
export const AppViewColumn = ({contentWidth, children}: PropsWithChildren<AppViewColumnProps>) => {
  const {commonStyles} = useStyles();
  const {widthClass} = useFormFactor();
  const width = useAvailableWidth();
  const {layout} = useStyles();
  const {isWithinContentColumn} = useContentColumn();
  const isWithinSheet = useIsWithinContainer();

  const apply = shouldApplyContentColumn({
    widthClass,
    isWithinContentColumn,
    isWithinSheet,
    isWithinSplitView: false,
    disabled: contentWidth === 'full',
  });
  const [claims, setClaims] = useState(0);
  const claimColumn = useCallback(() => {
    setClaims(count => count + 1);
    return () => setClaims(count => count - 1);
  }, []);
  const contextValue = useMemo(
    () =>
      apply
        ? {
            // Once a scroll container has taken the cap over this wrapper is full width, so siblings of that
            // scroll container (a composer, say) are not in a column and may cap themselves.
            isWithinContentColumn: claims === 0,
            contentWidth: contentWidth === 'wide' ? ('wide' as const) : ('reading' as const),
            claimColumn,
          }
        : {isWithinContentColumn},
    [apply, isWithinContentColumn, contentWidth, claimColumn, claims],
  );

  const style =
    !apply || claims > 0
      ? commonStyles.contentColumnFull
      : contentWidth === 'wide'
        ? commonStyles.contentColumnWide
        : commonStyles.contentColumn;

  // Only while the window is wider than the column; otherwise the lines would sit on the window edges.
  const cap = contentWidth === 'wide' ? layout.contentMaxWidthWide : layout.contentMaxWidth;
  const showBorders = apply && cap !== undefined && width > cap + 2;

  return (
    <ContentColumnContext.Provider value={contextValue}>
      {showBorders && (
        <View
          pointerEvents={'none'}
          style={contentWidth === 'wide' ? commonStyles.contentColumnBordersWide : commonStyles.contentColumnBorders}
        />
      )}
      <View style={style}>{children}</View>
    </ContentColumnContext.Provider>
  );
};
