import {NavigationRouteContext} from '@react-navigation/native';
import React, {type PropsWithChildren, useCallback, useContext, useEffect, useRef, useSyncExternalStore} from 'react';
import {View, type ViewInstance} from 'react-native';

import {HighlightOutline} from '#src/Components/Lists/HighlightOutline';
import {useRowHighlight} from '#src/Context/Contexts/RowGroupContext';
import {useScrollToView} from '#src/Context/Contexts/ScrollToViewContext';
import {isSettingHighlighted, subscribeSettingHighlight} from '#src/Libraries/Settings/SettingHighlight';

interface SettingAnchorProps extends PropsWithChildren {
  /** Unique on the screen. Matches the setting's `id` in the settings catalog. */
  id: string;
}

/**
 * Marks a setting that Settings search can open: it scrolls into view, and its row of the `RowGroup` is outlined
 * for a moment, label and help text included. Outside a group the setting itself is outlined. The switch, slider and
 * picker rows have one built in, named by their `testID`. Wrap any other control in one.
 *
 * The outline isn't animated, so it also shows on a device with animations turned off.
 */
export const SettingAnchor = ({id, children}: SettingAnchorProps) => {
  const screen = useContext(NavigationRouteContext)?.name;
  const highlightRow = useRowHighlight();
  const scrollToView = useScrollToView();
  const viewRef = useRef<ViewInstance>(null);
  const isHighlighted = useSyncExternalStore(subscribeSettingHighlight, () => isSettingHighlighted(screen, id));

  // The row outlines itself, so the label and help text beside a small control are pointed out with it.
  useEffect(() => {
    if (isHighlighted && highlightRow) {
      highlightRow(true);
      return () => highlightRow(false);
    }
  }, [highlightRow, isHighlighted]);

  const reveal = useCallback(() => {
    if (isHighlighted && viewRef.current) {
      scrollToView(viewRef.current);
    }
  }, [isHighlighted, scrollToView]);

  // The page may be open already, beside the list on a tablet. A page that is just opening has no layout until onLayout.
  useEffect(reveal, [reveal]);

  return (
    <View ref={viewRef} onLayout={reveal}>
      {children}
      {isHighlighted && !highlightRow ? <HighlightOutline /> : null}
    </View>
  );
};
