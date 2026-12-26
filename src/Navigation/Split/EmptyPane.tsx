import {getDefaultHeaderHeight} from '@react-navigation/elements';
import React, {useMemo, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View, type ViewStyle} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useMaintenanceBlocked} from '#src/Hooks/Server/useMaintenanceBlocked';
import {SplitBannerSpacer} from '#src/Navigation/Split/SplitBannerSpacer';

/** What the detail pane says while nothing is open in it. */
export interface EmptyPaneContent {
  icon: string;
  title: string;
  text: string;
}

interface EmptyPaneProps extends EmptyPaneContent {
  /** The pane's width, which the header band is measured for. */
  width: number;
  /** Leaves out `text`, because the list has nothing to choose. */
  hidesText: boolean;
  /** The list still works in maintenance mode, as Settings does, so the pane still says to pick from it. */
  listOpensInMaintenance: boolean;
}

const fixedStyles = StyleSheet.create({
  fill: {flex: 1},
  body: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8},
  center: {textAlign: 'center'},
});

/**
 * The detail pane with nothing open: an empty header band the height of a real header, so the two panes' headers line
 * up, then an icon, a title and one line of text, centered in the rest. Blank while maintenance mode keeps the user out,
 * when there is nothing in the list to choose, unless the list is one that maintenance mode leaves alone.
 */
export const EmptyPane = ({icon, title, text, width, hidesText, listOpensInMaintenance}: EmptyPaneProps) => {
  const {theme} = useAppTheme();
  const isBlocked = useMaintenanceBlocked() && !listOpensInMaintenance;
  const {commonStyles, screenOptions} = useStyles();
  const insets = useSafeAreaInsets();
  // Only a phone's header depends on the pane's height, and a phone never splits; the measure keeps the call honest.
  const [height, setHeight] = useState(0);
  const headerHeight = getDefaultHeaderHeight({width, height}, false, insets.top);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {...commonStyles.background, ...fixedStyles.fill},
        band: {...(StyleSheet.flatten(screenOptions.headerStyle) as ViewStyle), height: headerHeight},
        title: {...fixedStyles.center},
        text: {...fixedStyles.center, color: theme.colors.onSurfaceVariant},
      }),
    [commonStyles.background, headerHeight, screenOptions.headerStyle, theme.colors.onSurfaceVariant],
  );

  return (
    <View
      style={styles.root}
      testID={'emptyPane'}
      onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}>
      <View style={styles.band} />
      <SplitBannerSpacer />
      {!isBlocked && (
        <View style={fixedStyles.body}>
          <AppIcon icon={icon} size={48} color={theme.colors.onSurfaceVariant} />
          <Text variant={'titleMedium'} style={styles.title}>
            {title}
          </Text>
          {!hidesText && (
            <Text variant={'bodyMedium'} style={styles.text}>
              {text}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};
