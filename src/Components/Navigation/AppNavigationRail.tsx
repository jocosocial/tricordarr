import React, {useCallback, useEffect, useMemo} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {NavigationRailFooter} from '#src/Components/Navigation/NavigationRailFooter';
import {NavigationRailHamburger} from '#src/Components/Navigation/NavigationRailHamburger';
import {NavigationRailRow} from '#src/Components/Navigation/NavigationRailRow';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useRailWidth} from '#src/Hooks/Layout/useRailWidth';
import {useStackHeaderHeight} from '#src/Hooks/Layout/useStackHeaderHeight';
import {useDrawerItemPress} from '#src/Hooks/UI/useDrawerItemPress';
import {useDrawerSections} from '#src/Hooks/UI/useDrawerSections';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {buildRailEntries, findRailSettingsItem, type RailEntry} from '#src/Libraries/Drawer/RailEntries';
import {RAIL_ANIMATION_MS, RAIL_ICON_SIZE, RAIL_ROW_INSET} from '#src/Libraries/Layout/NavRail';

/**
 * The tablet navigation rail (Layout.md section 7): a docked column beside the content, Home Assistant style. Collapsed
 * it is icons only; the hamburger docks it open to show labels and section headers, and the content reflows beside it
 * (no overlay, no scrim). Open or closed is a persisted per-device preference, and navigating never changes it.
 *
 * From the top: a header block the height of a stack header (hamburger, and the app title when open) whose hairline lines
 * up with the one under each screen header; a vertical-only scrolling list of every drawer destination (the Main tabs
 * first, then each section, a divider between them); and a fixed footer with Settings, Notifications and Account. The right-edge hairline belongs to the part below the header, so
 * the header band is one unbroken horizontal bar.
 *
 * It is the tab navigator's custom tab bar in the slot `tabBarPosition: 'left'` gives it, a layout sibling of the
 * scenes. Its width animates to the target `useRailWidth()` also publishes through RailInsetContext. The tab navigator's
 * AppTabBar zeroes `footerHeight` (no bottom bar) and publishes the tab props the rows use.
 */
export const AppNavigationRail = () => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useStackHeaderHeight();
  const {railExpanded, toggleRailExpanded} = useDrawer();
  const sections = useDrawerSections();
  const onItemPress = useDrawerItemPress();
  const settingsItem = useMemo(() => findRailSettingsItem(sections), [sections]);
  const entries = useMemo(() => buildRailEntries(sections, railExpanded), [sections, railExpanded]);

  const targetWidth = useRailWidth();
  const reducedMotion = useReducedMotion();
  const width = useSharedValue(targetWidth);
  useEffect(() => {
    width.value = reducedMotion
      ? targetWidth
      : withTiming(targetWidth, {duration: RAIL_ANIMATION_MS, easing: Easing.out(Easing.cubic)});
  }, [reducedMotion, targetWidth, width]);
  const animatedWidth = useAnimatedStyle(() => ({width: width.value}));

  const styles = useMemo(
    () =>
      StyleSheet.create({
        rail: {
          flex: 1,
          paddingLeft: insets.left,
          overflow: 'hidden',
          backgroundColor: theme.colors.elevation.level2,
        },
        body: {
          flex: 1,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: theme.colors.outlineVariant,
        },
        header: {
          height: headerHeight,
          paddingTop: insets.top,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: RAIL_ROW_INSET,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.outlineVariant,
        },
        title: {
          marginLeft: 8,
          color: theme.colors.onSurface,
        },
        list: {
          flex: 1,
        },
        listContent: {
          paddingTop: RAIL_ROW_INSET * 2,
        },
        sectionHeader: {
          marginHorizontal: RAIL_ROW_INSET * 3,
          marginTop: 8,
          marginBottom: RAIL_ROW_INSET,
          color: theme.colors.onSurfaceVariant,
        },
        divider: {
          height: StyleSheet.hairlineWidth,
          marginHorizontal: RAIL_ROW_INSET * 2,
          marginTop: RAIL_ROW_INSET,
          marginBottom: RAIL_ROW_INSET * 2,
          backgroundColor: theme.colors.outlineVariant,
        },
        footer: {
          paddingTop: RAIL_ROW_INSET * 2,
          paddingBottom: insets.bottom,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.outlineVariant,
        },
      }),
    [
      headerHeight,
      insets.bottom,
      insets.left,
      insets.top,
      theme.colors.elevation.level2,
      theme.colors.onSurface,
      theme.colors.onSurfaceVariant,
      theme.colors.outlineVariant,
    ],
  );

  const renderEntry = useCallback(
    (entry: RailEntry) => {
      switch (entry.kind) {
        case 'divider':
          return <View key={entry.key} style={styles.divider} />;
        case 'header':
          return (
            <Text key={entry.key} variant={'labelMedium'} style={styles.sectionHeader} numberOfLines={1}>
              {entry.title}
            </Text>
          );
        case 'item': {
          const item: DrawerItem = entry.item;
          return (
            <NavigationRailRow
              key={entry.key}
              label={item.label}
              active={item.active}
              expanded={railExpanded}
              badge={item.badge}
              renderIcon={color => <AppIcon icon={item.icon} color={color} size={RAIL_ICON_SIZE} />}
              onPress={() => onItemPress(item)}
              testID={`navigationRail-${item.key}-button`}
            />
          );
        }
      }
    },
    [onItemPress, railExpanded, styles],
  );

  return (
    <Animated.View style={animatedWidth}>
      <View style={styles.rail}>
        <View style={styles.header}>
          <NavigationRailHamburger onPress={toggleRailExpanded} expanded={railExpanded} />
          {railExpanded && (
            <Text variant={'titleMedium'} style={styles.title} numberOfLines={1}>
              Tricordarr
            </Text>
          )}
        </View>
        <View style={styles.body}>
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            scrollsToTop={false}
            bounces={false}
            overScrollMode={'never'}
            showsVerticalScrollIndicator={false}
            testID={'navigationRailList-scrollView'}>
            {entries.map(renderEntry)}
          </ScrollView>
          <View style={styles.footer}>
            <NavigationRailFooter expanded={railExpanded} settings={settingsItem} onSettingsPress={onItemPress} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
};
