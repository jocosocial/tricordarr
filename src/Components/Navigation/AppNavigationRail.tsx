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
import {NavigationRailSectionBand} from '#src/Components/Navigation/NavigationRailSectionBand';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useRailGestureExclusion} from '#src/Hooks/Layout/useRailGestureExclusion';
import {useRailWidth} from '#src/Hooks/Layout/useRailWidth';
import {useStackHeaderHeight} from '#src/Hooks/Layout/useStackHeaderHeight';
import {useDrawerItemPress} from '#src/Hooks/UI/useDrawerItemPress';
import {useDrawerSections} from '#src/Hooks/UI/useDrawerSections';
import type {DrawerItem} from '#src/Libraries/Drawer/DrawerSections';
import {buildRailEntries, findRailPinnedItems, type RailEntry} from '#src/Libraries/Drawer/RailEntries';
import {
  clampRailDragWidth,
  getRailSnapDuration,
  getRailSnapExpanded,
  getRailWidth,
  RAIL_ANIMATION_MS,
  RAIL_ICON_SIZE,
  RAIL_ROW_INSET,
  RAIL_SWIPE_ACTIVE_OFFSET_X,
  RAIL_SWIPE_FAIL_OFFSET_Y,
} from '#src/Libraries/Layout/NavRail';

interface RailDestinationRowProps {
  item: DrawerItem;
  expanded: boolean;
  onItemPress: (item: DrawerItem) => void;
}

/**
 * One drawer item as a rail row. Memoized with stable icon and press callbacks, so a rail re-render (the width, a
 * badge elsewhere) skips rows whose item has not changed.
 */
const RailDestinationRow = React.memo(({item, expanded, onItemPress}: RailDestinationRowProps) => {
  const renderIcon = useCallback(
    (color: string) => <AppIcon icon={item.icon} color={color} size={RAIL_ICON_SIZE} />,
    [item.icon],
  );
  const onPress = useCallback(() => onItemPress(item), [item, onItemPress]);
  return (
    <NavigationRailRow
      label={item.label}
      active={item.active}
      expanded={expanded}
      badge={item.badge}
      badgeStyle={item.badgeStyle}
      renderIcon={renderIcon}
      onPress={onPress}
      testID={`navigationRail-${item.key}-button`}
    />
  );
});

/**
 * The tablet navigation rail: a docked column beside the content, Home Assistant style. Collapsed
 * it is icons only; the hamburger docks it open to show labels and section titles on the bands, and the content reflows beside it
 * (no overlay, no scrim). Open or closed is a persisted per-device preference, and navigating never changes it.
 *
 * From the top: a header block the height of a stack header (hamburger, and the app title when open) whose hairline lines
 * up with the one under each screen header; a vertical-only scrolling list of every drawer destination (the Main tabs
 * first, then each section, a labelled hairline band between them); and a fixed footer that holds Settings, Account and
 * other persistent icons. The right-edge hairline belongs to the part below the header, so the header band is one
 * unbroken horizontal bar.
 *
 * It is the tab navigator's custom tab bar in the slot `tabBarPosition: 'left'` gives it, a layout sibling of the
 * scenes. Its width animates to the target `useRailWidth()` also publishes through RailInsetContext. The tab navigator's
 * AppTabBar zeroes `footerHeight` (no bottom bar) and publishes the tab props the rows use.
 *
 * Tapping the band between two sections does the same as the hamburger, closer to the thumb.
 *
 * A horizontal swipe anywhere on the rail (header, list, footer) drags it open or closed, the width following the
 * finger on the UI thread. On release it snaps by position or fling and persists the result through the same path as
 * the hamburger. It is a Pan that waits for sideways movement and fails on vertical movement, so taps and the list's
 * vertical scrolling work as before. The content's left edge is not used: it belongs to the stack's back swipe.
 *
 * See docs/architecture/interface/layout.md.
 */
export const AppNavigationRail = () => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useStackHeaderHeight();
  const {railExpanded, toggleRailExpanded, setRailExpanded} = useDrawer();
  const sections = useDrawerSections();
  const onItemPress = useDrawerItemPress();
  const pinnedItems = useMemo(() => findRailPinnedItems(sections), [sections]);
  const entries = useMemo(() => buildRailEntries(sections), [sections]);

  const targetWidth = useRailWidth();
  // Reserves the middle of the list from Android's system Back gesture (see the hook).
  const {listRef, onListLayout} = useRailGestureExclusion(targetWidth);
  const reducedMotion = useReducedMotion();
  const width = useSharedValue(targetWidth);
  // The settled width the persisted state asks for, readable from the drag's worklets, which cannot see React state.
  const settledWidth = useSharedValue(targetWidth);
  const dragStartWidth = useSharedValue(targetWidth);
  const dragStartTranslationX = useSharedValue(0);
  // Where the width is currently headed. A drag's snap sets it before it persists the new state, so the effect below
  // does not restart an animation that is already on its way to the same place.
  const animationTarget = useSharedValue(targetWidth);
  useEffect(() => {
    settledWidth.set(targetWidth);
    if (animationTarget.get() === targetWidth) {
      return;
    }
    animationTarget.set(targetWidth);
    width.set(
      reducedMotion
        ? targetWidth
        : withTiming(targetWidth, {duration: RAIL_ANIMATION_MS, easing: Easing.out(Easing.cubic)}),
    );
  }, [animationTarget, reducedMotion, settledWidth, targetWidth, width]);
  const animatedWidth = useAnimatedStyle(() => ({width: width.value}));

  // Dragging runs on the UI thread, so the width follows the finger without a JS round trip. The snap also starts on the
  // UI thread the moment the finger lifts, timed by how far it has left to go and how fast it was thrown. Only once it
  // lands does it persist the new state with setRailExpanded, so the re-render and the config write that follow never
  // hold up or interrupt the motion.
  const leftInset = insets.left;
  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-RAIL_SWIPE_ACTIVE_OFFSET_X, RAIL_SWIPE_ACTIVE_OFFSET_X])
        .failOffsetY([-RAIL_SWIPE_FAIL_OFFSET_Y, RAIL_SWIPE_FAIL_OFFSET_Y])
        .onStart(event => {
          'worklet';
          cancelAnimation(width);
          animationTarget.set(-1);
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
          const fromWidth = width.get();
          const expanded = getRailSnapExpanded({width: fromWidth, velocityX: event.velocityX, leftInset});
          const snapWidth = getRailWidth({expanded, leftInset});
          const changesState = snapWidth !== settledWidth.get();
          animationTarget.set(snapWidth);
          if (reducedMotion) {
            width.set(snapWidth);
            if (changesState) {
              scheduleOnRN(setRailExpanded, expanded);
            }
            return;
          }
          const duration = getRailSnapDuration({fromWidth, toWidth: snapWidth, velocityX: event.velocityX});
          width.set(
            withTiming(snapWidth, {duration, easing: Easing.out(Easing.quad)}, finished => {
              if (finished && changesState) {
                scheduleOnRN(setRailExpanded, expanded);
              }
            }),
          );
        }),
    [
      animationTarget,
      dragStartTranslationX,
      dragStartWidth,
      leftInset,
      reducedMotion,
      setRailExpanded,
      settledWidth,
      width,
    ],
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
      theme.colors.outlineVariant,
    ],
  );

  const renderEntry = useCallback(
    (entry: RailEntry) => {
      switch (entry.kind) {
        case 'band':
          return (
            <NavigationRailSectionBand
              key={entry.key}
              title={entry.title}
              width={width}
              leftInset={leftInset}
              onPress={toggleRailExpanded}
            />
          );
        case 'item':
          return (
            <RailDestinationRow key={entry.key} item={entry.item} expanded={railExpanded} onItemPress={onItemPress} />
          );
      }
    },
    [leftInset, onItemPress, railExpanded, toggleRailExpanded, width],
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
              ref={listRef}
              onLayout={onListLayout}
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
              <NavigationRailFooter expanded={railExpanded} pinned={pinnedItems} onPinnedPress={onItemPress} />
            </View>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
};
