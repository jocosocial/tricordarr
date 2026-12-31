import {NavigationRouteContext} from '@react-navigation/native';
import {FlashList, type FlashListProps, type FlashListRef, type ListRenderItem} from '@shopify/flash-list';
import React, {forwardRef, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';

import {FloatingScrollButtonsView} from '#src/Components/Buttons/FloatingScrollButtonsView';
import {ImageViewport} from '#src/Components/Views/Image/ImageViewport';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useHeldOrder} from '#src/Hooks/List/useHeldOrder';
import {wasHeldUnderAnotherOrder} from '#src/Libraries/List/HeldOrder';
import {isIPad} from '#src/Libraries/Platform/Detection';
import {getRestoredScrollOffset, rememberScrollOffset} from '#src/Libraries/ScrollRestoration';
import type {MaintainVisibleContentPosition} from '#src/Types/Lists';

interface AppFlashListProps<TItem> {
  handleLoadNext?: () => void;
  onEndReachedThreshold?: number;
  onStartReachedThreshold?: number;
  keyExtractor?: (item: TItem, index: number) => string;
  initialScrollIndex?: number;
  initialScrollIndexParams?: FlashListProps<TItem>['initialScrollIndexParams'];
  renderListHeader?: React.ComponentType<any>;
  renderListFooter?: React.ComponentType<any>;
  renderItem: ListRenderItem<TItem>;
  data: TItem[];
  renderItemSeparator?: React.ComponentType<any>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** When set (e.g. { disabled: true }), forwarded to FlashList to control scroll correction on reorder. */
  maintainVisibleContentPosition?: MaintainVisibleContentPosition;
  onScrollThreshold?: (condition: boolean) => void;
  /** Told where the list is each time it scrolls. A list starts at 0 without telling. Must not re-render the list. */
  onScrollOffset?: (offset: number) => void;
  listStyle?: StyleProp<ViewStyle>;
  enableScrollButton?: boolean;
  numColumns?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  extraData?: any;
  style?: ViewStyle;
  scrollButtonSmall?: boolean;
  /** Anchor the scroll buttons above a bottom-right FAB. Set by screens that render one. */
  scrollButtonRaised?: boolean;
  /**
   * Come back where the user left the list when the screen is mounted again (a tablet crossing between one pane and two
   * remounts it). Needs the list to be on a screen.
   */
  restoreScroll?: boolean;
  masonry?: boolean;
  /**
   * Whether a tap on an iPhone's status bar scrolls the list to its top. Always off on an iPad, where a tap on a header
   * button would do it too.
   */
  scrollsToTop?: boolean;
  /** Called when the first rows are drawn and in place. */
  onLoad?: () => void;
  /**
   * Keep the rows in the order they were shown in while the cache moves them, until the user refreshes or goes to the
   * top by anything but dragging. Needs a `keyExtractor` that is the same function on every render. See the Lists page
   * of the handbook.
   */
  holdOrder?: boolean;
  /** The sort and filter the list shows. When it changes, a list that holds its order starts again from its top. */
  orderKey?: string;
  /** Changes when something asks the list to go to its top, as `useScrollToTopSignal` does. */
  scrollToTopIntent?: number;
  /** Forwarded to FlashList; `useGridScrollAnchor` uses it to track the first visible item. */
  onViewableItemsChanged?: FlashListProps<TItem>['onViewableItemsChanged'];
  viewabilityConfig?: FlashListProps<TItem>['viewabilityConfig'];
}

/** How long a restored list waits for its rows to be measured before it asks for its offset again. */
const RESTORE_SCROLL_SETTLE_MS = 150;

/** How far from its top a list still counts as resting there. Less than a row, so a new first row is seen. */
const AT_TOP_OFFSET = 40;

const AppFlashListInner = <TItem,>(
  {
    scrollButtonSmall,
    scrollButtonRaised,
    restoreScroll,
    onEndReachedThreshold = 1,
    keyExtractor,
    /** 0 == first item, undefined == start, including header */
    initialScrollIndex,
    initialScrollIndexParams,
    renderListHeader,
    renderListFooter,
    renderItem,
    renderItemSeparator,
    data,
    refreshControl,
    maintainVisibleContentPosition,
    onScrollThreshold,
    onScrollOffset,
    enableScrollButton,
    numColumns,
    handleLoadNext,
    extraData,
    style,
    contentContainerStyle,
    masonry = false,
    scrollsToTop = true,
    onViewableItemsChanged,
    viewabilityConfig,
    onLoad,
    holdOrder = false,
    orderKey,
    scrollToTopIntent,
  }: AppFlashListProps<TItem>,
  ref: React.ForwardedRef<FlashListRef<TItem>>,
) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {appConfig} = useConfig();
  // The last row rests clear of the bottom inset and scrolls under it (see ScreenBottomInsetContext).
  const bottomInset = useScreenBottomInset();
  const listContentStyle = useMemo(() => {
    if (!bottomInset) {
      return contentContainerStyle;
    }
    const flattened = StyleSheet.flatten(contentContainerStyle) ?? {};
    return {...flattened, paddingBottom: (Number(flattened.paddingBottom) || 0) + bottomInset};
  }, [bottomInset, contentContainerStyle]);
  /**
   * The scroll buttons need a handle on the list even when the caller passes no ref, so the list
   * always holds its own ref and mirrors it to the forwarded one (object or callback).
   */
  const internalRef = useRef<FlashListRef<TItem> | null>(null);
  const setRefs = useCallback(
    (instance: FlashListRef<TItem> | null) => {
      internalRef.current = instance;
      if (typeof ref === 'function') {
        ref(instance);
      } else if (ref) {
        ref.current = instance;
      }
    },
    [ref],
  );
  const effectiveScrollButton = enableScrollButton ?? appConfig.userPreferences.showScrollButton;
  const routeKey = useContext(NavigationRouteContext)?.key;
  const restoreKey = restoreScroll ? routeKey : undefined;
  const [showScrollButtons, setShowScrollButtons] = useState(false);
  const [atBottom, setAtBottom] = useState(false);

  // Read before the hook below remembers this mount's order. The sort or filter changed while the list was away
  // (a new one shows a loading view first), so this is a new list and not one coming back to its place.
  const [startsOver] = useState(() => holdOrder && !!restoreKey && wasHeldUnderAnotherOrder(restoreKey, orderKey));
  const {rows, releaseOrder} = useHeldOrder({
    data,
    getKey: keyExtractor,
    enabled: holdOrder,
    // The spinner only shows for a refresh the user asked for, so the list follows the cache until it stops.
    following: refreshControl?.props.refreshing === true,
    orderKey,
    rememberKey: restoreKey,
  });
  // Whether the list rests at its top, as state for what is drawn and as a ref for the scroll handlers.
  const [atTop, setAtTop] = useState(true);
  const atTopRef = useRef(true);
  // Set while the list is on its way to the top because the user asked, so the order is released when it arrives. The
  // rows then change places at the top, not under a scroll that is still moving.
  const releaseOnArrival = useRef(false);

  /**
   * Go to the top because the user asked to, and take the cache's order there. Going to the top and refreshing the
   * order are one thing to the user, so everything that does the first goes through here.
   */
  const scrollToTop = useCallback(
    (animated: boolean) => {
      if (atTopRef.current) {
        releaseOrder();
      } else {
        releaseOnArrival.current = true;
      }
      internalRef.current?.scrollToOffset({offset: 0, animated});
      if (restoreKey) {
        rememberScrollOffset(restoreKey, 0);
      }
    },
    [releaseOrder, restoreKey],
  );

  /**
   * Callback handler for when the scroll button is pressed.
   * Used to track some state for the list contentHeight and would do
   * ref.current?.scrollToOffset({offset: contentHeight, animated: true});
   */
  const handleScrollButtonPress = useCallback(() => scrollToTop(true), [scrollToTop]);

  useEffect(() => {
    if (scrollToTopIntent) {
      scrollToTop(false);
    }
  }, [scrollToTop, scrollToTopIntent]);

  // A new sort or filter is a new list, which starts at its top. The hook has already taken the cache's order.
  const shownOrderKey = useRef(orderKey);
  useEffect(() => {
    if (shownOrderKey.current !== orderKey) {
      shownOrderKey.current = orderKey;
      internalRef.current?.scrollToOffset({offset: 0, animated: false});
      if (restoreKey) {
        rememberScrollOffset(restoreKey, 0);
      }
    }
  }, [orderKey, restoreKey]);

  /** Tracks whether the list rests at its top, and releases the order when a scroll the user asked for arrives. */
  const trackTop = useCallback(
    (offset: number) => {
      const nowAtTop = offset <= AT_TOP_OFFSET;
      if (nowAtTop !== atTopRef.current) {
        atTopRef.current = nowAtTop;
        setAtTop(nowAtTop);
      }
      if (nowAtTop && releaseOnArrival.current) {
        releaseOnArrival.current = false;
        releaseOrder();
      }
    },
    [releaseOrder],
  );

  // A drag takes over from a scroll to the top, and dragging to the top is not asking for a new order.
  const onScrollBeginDrag = useCallback(() => {
    releaseOnArrival.current = false;
  }, []);

  // iOS scrolled the list to its top after a tap on the status bar. No finger left the list, so
  // the place to come back to is noted here.
  const onScrollToTop = useCallback(() => {
    releaseOnArrival.current = false;
    releaseOrder();
    if (restoreKey) {
      rememberScrollOffset(restoreKey, 0);
    }
  }, [releaseOrder, restoreKey]);

  // A row that arrives above the rows on screen must not move them, which FlashList sees to. At the top it would hide
  // a new first row above the screen, so there the list lets the rows move down instead.
  const positionHolding = useMemo(
    () => (holdOrder && atTop ? {...maintainVisibleContentPosition, disabled: true} : maintainVisibleContentPosition),
    [atTop, holdOrder, maintainVisibleContentPosition],
  );

  /** Scroll to the final item in the list. */
  const handleScrollToEnd = useCallback(() => {
    internalRef.current?.scrollToEnd({animated: true});
  }, []);

  /**
   * Show the scroll buttons when a certain scroll threshold has been hit.
   * Allows for a callback to be triggered on that same threshold.
   */
  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
      const distanceFromTop = contentOffset.y;
      const scrollableHeight = Math.max(0, contentSize.height - layoutMeasurement.height);
      /**
       * Lists that cannot scroll past the default threshold would otherwise lose a
       * direction's button while still scrollable, which makes the buttons vanish at
       * the ends of shorter lists. Scale the threshold down instead.
       */
      const scrollThreshold = Math.min(
        styleDefaults.listScrollThreshold,
        Math.max(scrollableHeight / 3, styleDefaults.marginSize),
      );
      const scrollThresholdCondition = distanceFromTop > styleDefaults.listScrollThreshold;
      // Both buttons share the hidden range near the top and stay put near the bottom, as on inverted lists.
      setShowScrollButtons(distanceFromTop > scrollThreshold);
      // Disables the scroll-to-end button once the list is already at its end.
      setAtBottom(scrollableHeight - distanceFromTop <= styleDefaults.marginSize);
      if (onScrollThreshold) {
        onScrollThreshold(scrollThresholdCondition);
      }
    },
    [onScrollThreshold, styleDefaults.listScrollThreshold, styleDefaults.marginSize],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScrollOffset?.(event.nativeEvent.contentOffset.y);
      if (holdOrder) {
        trackTop(event.nativeEvent.contentOffset.y);
      }
      if (effectiveScrollButton) {
        onScroll(event);
      }
    },
    [effectiveScrollButton, holdOrder, onScroll, onScrollOffset, trackTop],
  );

  // Only where the user's finger left the list, so a layout that moves the offset (the list rebuilt for another width,
  // out of sight) is never taken for the place they were reading.
  const ignoreScrollEndsUntil = useRef(0);
  const onUserScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (restoreKey && Date.now() > ignoreScrollEndsUntil.current) {
        rememberScrollOffset(restoreKey, event.nativeEvent.contentOffset.y);
      }
    },
    [restoreKey],
  );

  // Back to where the list was when this screen was last mounted, once the list has laid out its first rows. The rows'
  // real heights are not known yet, so the offset is asked for again once they have been measured.
  const handleLoad = useCallback(() => {
    onLoad?.();
    if (restoreKey && startsOver) {
      rememberScrollOffset(restoreKey, 0);
    }
    const offset = restoreKey ? getRestoredScrollOffset(restoreKey) : undefined;
    if (!offset) {
      return;
    }
    // A programmatic scroll ends like a flick does, and a list that is not measured yet clamps it, so its end is no place.
    ignoreScrollEndsUntil.current = Date.now() + RESTORE_SCROLL_SETTLE_MS * 3;
    const restore = () => internalRef.current?.scrollToOffset({offset, animated: false});
    restore();
    setTimeout(restore, RESTORE_SCROLL_SETTLE_MS);
  }, [onLoad, restoreKey, startsOver]);

  // https://github.com/facebook/react-native/issues/25239
  return (
    <ImageViewport style={commonStyles.flex}>
      <FlashList
        ref={setRefs}
        data={rows}
        renderItem={renderItem}
        onScroll={effectiveScrollButton || onScrollOffset || holdOrder ? handleScroll : undefined}
        onScrollBeginDrag={holdOrder ? onScrollBeginDrag : undefined}
        onScrollToTop={holdOrder || restoreKey ? onScrollToTop : undefined}
        onScrollEndDrag={restoreKey ? onUserScrollEnd : undefined}
        onMomentumScrollEnd={restoreKey ? onUserScrollEnd : undefined}
        onLoad={restoreKey || onLoad ? handleLoad : undefined}
        onEndReachedThreshold={onEndReachedThreshold}
        keyExtractor={keyExtractor}
        initialScrollIndex={initialScrollIndex}
        initialScrollIndexParams={initialScrollIndexParams}
        ListFooterComponent={renderListFooter}
        ListHeaderComponent={renderListHeader}
        ItemSeparatorComponent={renderItemSeparator}
        refreshControl={refreshControl}
        numColumns={numColumns}
        onEndReached={handleLoadNext}
        extraData={extraData}
        style={style}
        contentContainerStyle={listContentStyle}
        maintainVisibleContentPosition={positionHolding}
        // columnWrapperStyle is not supported in FlashList v2.
        masonry={masonry}
        scrollsToTop={scrollsToTop && !isIPad}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />
      {effectiveScrollButton && showScrollButtons && (
        <FloatingScrollButtonsView
          bottomInset={bottomInset}
          small={scrollButtonSmall}
          raised={scrollButtonRaised}
          actions={[
            {testID: 'flashListScrollUp-button', icon: AppIcons.scrollUp, onPress: handleScrollButtonPress},
            {
              testID: 'flashListScrollDown-button',
              icon: AppIcons.scrollDown,
              onPress: handleScrollToEnd,
              disabled: atBottom,
            },
          ]}
        />
      )}
    </ImageViewport>
  );
};

export const AppFlashList = forwardRef(AppFlashListInner) as <TItem>(
  props: AppFlashListProps<TItem> & {ref?: React.ForwardedRef<FlashListRef<TItem>>},
) => ReturnType<typeof AppFlashListInner>;
