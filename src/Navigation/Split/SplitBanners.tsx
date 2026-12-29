import {getDefaultHeaderHeight} from '@react-navigation/elements';
import React, {useMemo} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppBanners} from '#src/Components/Views/Warnings/AppBanners';

interface SplitBannersProps {
  /** The width of both panes together. */
  width: number;
  /** The screen in the list pane shows times. */
  listShowsTimes: boolean;
  /** The screen in the list pane is for event hosts. */
  listForEventHosts: boolean;
  /** The screen in the list pane says the server is in maintenance itself. */
  hidesMaintenance: boolean;
  /** Told the banners' height whenever it changes, 0 when none is showing. */
  onHeight: (height: number) => void;
}

/**
 * The app's banners, once, across both panes of a split view. Each pane has its own header, so the banners lie over the
 * panes just below the two headers, and every pane leaves that much room (`SplitBannerSpacer`).
 */
export const SplitBanners = ({
  width,
  listShowsTimes,
  listForEventHosts,
  hidesMaintenance,
  onHeight,
}: SplitBannersProps) => {
  const insets = useSafeAreaInsets();
  // Only a phone's header depends on the height, and a phone never splits.
  const top = getDefaultHeaderHeight({width, height: 0}, false, insets.top);
  const styles = useMemo(() => StyleSheet.create({banners: {position: 'absolute', top, left: 0, right: 0}}), [top]);

  return (
    <View
      style={styles.banners}
      testID={'splitBanners'}
      onLayout={(event: LayoutChangeEvent) => onHeight(event.nativeEvent.layout.height)}>
      <AppBanners
        disableMinAccessLevelWarning={hidesMaintenance}
        showsTimes={listShowsTimes}
        forEventHosts={listForEventHosts}
      />
    </View>
  );
};
