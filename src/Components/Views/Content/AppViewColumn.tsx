import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';
import {View} from 'react-native';

import {ContentColumnContext, useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useFormFactor, useIsWithinSheet} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useGutterTapCollapse} from '#src/Hooks/Layout/useGutterTapCollapse';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';
import {usePane} from '#src/Navigation/Split/Panes';

interface AppViewColumnProps {
  contentWidth: 'reading' | 'wide' | 'full';
}

/**
 * The content column `AppView` puts around a screen's children: centered and width-capped on medium
 * and expanded widths, full width on phones, for `contentWidth='full'`, or when something above has
 * already capped. Provides ContentColumnContext so nothing inside caps a second time.
 *
 * A scroll container inside can take the cap over (see ContentColumnContext.claimColumn). The wrapper View is
 * always rendered and only its style changes, from capped to full width, so nothing remounts.
 *
 * It is also the one place that sees every screen's gutter: a full-width outer View listens for taps (without taking
 * the touch) and, while the docked rail is expanded, a tap in the empty strip left of the column collapses the rail
 * (useGutterTapCollapse).
 */
export const AppViewColumn = ({contentWidth, children}: PropsWithChildren<AppViewColumnProps>) => {
  const {commonStyles, layout} = useStyles();
  const {widthClass} = useFormFactor();
  const {isWithinContentColumn} = useContentColumn();
  const isWithinSheet = useIsWithinSheet();
  const pane = usePane();

  const apply = shouldApplyContentColumn({
    widthClass,
    isWithinContentColumn,
    isWithinSheet,
    isWithinSplitView: pane === 'list',
    disabled: contentWidth === 'full',
  });
  const navChrome = useNavChrome();
  const {railExpanded} = useDrawer();
  const columnMaxWidth = contentWidth === 'wide' ? layout.contentMaxWidthWide : layout.contentMaxWidth;
  const gutterTap = useGutterTapCollapse({
    enabled: apply && navChrome === 'rail' && !!railExpanded,
    columnMaxWidth,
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

  return (
    <ContentColumnContext.Provider value={contextValue}>
      <View style={commonStyles.flex} collapsable={false} {...gutterTap}>
        <View style={style}>{children}</View>
      </View>
    </ContentColumnContext.Provider>
  );
};
