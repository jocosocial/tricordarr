import React, {useCallback, useEffect, useMemo} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {Text} from 'react-native-paper';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {scheduleOnRN} from 'react-native-worklets';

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
import {
  clampRailDragWidth,
  getRailSnapExpanded,
  getRailWidth,
  RAIL_ANIMATION_MS,
  RAIL_ICON_SIZE,
  RAIL_ROW_INSET,
  RAIL_SWIPE_ACTIVE_OFFSET_X,
  RAIL_SWIPE_FAIL_OFFSET_Y,
} from '#src/Libraries/Layout/NavRail';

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
 *
 * A horizontal swipe anywhere on the rail (header, list, footer) drags it open or closed, the width following the
 * finger on the UI thread. On release it snaps by position or fling and persists the result through the same path as
 * the hamburger. It is a Pan that waits for sideways movement and fails on vertical movement, so taps and the list's
 * vertical scrolling work as before. The content's left edge is not used: it belongs to the stack's back swipe
 * (Layout.md section 7.8).
 */
export const AppNavigationRail = () => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useStackHeaderHeight();
  const {railExpanded, toggleRailExpanded, setRailExpanded} = useDrawer();
  const sections = useDrawerSections();
  const onItemPress = useDrawerItemPress();
  const settingsItem = useMemo(() => findRailSettingsItem(sections), [sections]);
  const entries = useMemo(() => buildRailEntries(sections, railExpanded), [sections, railExpanded]);

  const targetWidth = useRailWidth();
  const reducedMotion = useReducedMotion();
  const width = useSharedValue(targetWidth);
  // The settled width the persisted state asks for, readable from the drag's worklets, which cannot see React state.
  const settledWidth = useSharedValue(targetWidth);
  const dragStartWidth = useSharedValue(targetWidth);
  const dragStartTranslationX = useSharedValue(0);
  useEffect(() => {
    settledWidth.set(targetWidth);
    width.value = reducedMotion
      ? targetWidth
      : withTiming(targetWidth, {duration: RAIL_ANIMATION_MS, easing: Easing.out(Easing.cubic)});
  }, [reducedMotion, settledWidth, targetWidth, width]);
  const animatedWidth = useAnimatedStyle(() => ({width: width.value}));

  // Dragging runs on the UI thread, so the width follows the finger without a JS round trip. The snap persists the new
  // state with setRailExpanded; the effect above then animates to it. A release back to the state it started in changes
  // nothing for that effect to react to, so the snap animates the width itself.
  const leftInset = insets.left;
  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-RAIL_SWIPE_ACTIVE_OFFSET_X, RAIL_SWIPE_ACTIVE_OFFSET_X])
        .failOffsetY([-RAIL_SWIPE_FAIL_OFFSET_Y, RAIL_SWIPE_FAIL_OFFSET_Y])
        .onStart(event => {
          'worklet';
          cancelAnimation(width);
          dragStartWidth.set(width.get());
          // Measure from where the drag took over, so the rail does not jump by the activation distance.
          dragStartTranslationX.set(event.translationX);
        })
        .onUpdate(event => {
          'worklet';
          width.set(
            clampRailDragWidth(dragStartWidth.get(), event.translationX - dragStartTranslationX.get(), leftInset),
          );
        })
        .onEnd(event => {
          'worklet';
          const expanded = getRailSnapExpanded({width: width.get(), velocityX: event.velocityX, leftInset});
          const snapWidth = getRailWidth({expanded, leftInset});
          if (snapWidth === settledWidth.get()) {
            width.set(
              reducedMotion
                ? snapWidth
                : withTiming(snapWidth, {duration: RAIL_ANIMATION_MS, easing: Easing.out(Easing.cubic)}),
            );
          } else {
            scheduleOnRN(setRailExpanded, expanded);
          }
        }),
    [dragStartTranslationX, dragStartWidth, leftInset, reducedMotion, setRailExpanded, settledWidth, width],
  );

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
    <GestureDetector gesture={swipeGesture}>
      <Animated.View style={animatedWidth} testID={'navigationRail-view'}>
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
    </GestureDetector>
  );
};
