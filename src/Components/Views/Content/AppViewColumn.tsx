import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';
import {View} from 'react-native';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useFormFactor, useIsWithinContainer} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {ContentColumnWidth} from '#src/Hooks/Layout/useColumnWidth';
import {shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';

interface AppViewColumnProps {
  contentWidth: ContentColumnWidth;
}

/**
 * The content column `AppView` puts around a screen's children: centered and width-capped on medium
 * and expanded widths, full width on phones, for `contentWidth='full'`, or when something above has
 * already capped. Provides ContentColumnContext so nothing inside caps a second time.
 *
 * A scroll container inside can take the cap over (see ContentColumnContext.claimColumn). The wrapper View is
 * always rendered and only its style changes, from capped to full width, so nothing remounts.
 */
export const AppViewColumn = ({contentWidth, children}: PropsWithChildren<AppViewColumnProps>) => {
  const {commonStyles} = useStyles();
  const {widthClass} = useFormFactor();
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
            contentWidth: contentWidth === 'full' ? undefined : contentWidth,
            claimColumn,
          }
        : {isWithinContentColumn},
    [apply, isWithinContentColumn, contentWidth, claimColumn, claims],
  );

  const style =
    !apply || claims > 0
      ? commonStyles.contentColumnFull
      : {
          reading: commonStyles.contentColumn,
          wide: commonStyles.contentColumnWide,
          document: commonStyles.contentColumnDocument,
          full: commonStyles.contentColumnFull,
        }[contentWidth];

  return (
    <ContentColumnContext.Provider value={contextValue}>
      <View style={style}>{children}</View>
    </ContentColumnContext.Provider>
  );
};
