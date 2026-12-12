import {FlashList, type FlashListRef} from '@shopify/flash-list';
import React, {type Dispatch, type SetStateAction, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {type SharedValue, useSharedValue} from 'react-native-reanimated';

import {ScheduleHeaderAllButton} from '#src/Components/Buttons/ScheduleHeaderAllButton';
import {ScheduleHeaderDayButton} from '#src/Components/Buttons/ScheduleHeaderDayButton';
import {ScrollShadowView, useScrollShadow} from '#src/Components/Views/Schedule/ScrollShadowView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {CruiseDayData} from '#src/Types';

interface ScheduleHeaderViewProps {
  selectedCruiseDay: number;
  setCruiseDay: Dispatch<SetStateAction<number>>;
  scrollToNow?: () => void;
  enableAll?: boolean;
  /**
   * Optional UI-thread mirror of the selected cruise day. A screen backed by a pager passes one
   * so the highlight switches the moment a drag crosses halfway, instead of waiting for the swipe
   * to settle and React to re-render. Callers without a pager omit it and get an internal value
   * that tracks selectedCruiseDay - the same behaviour as before.
   */
  liveSelectedDay?: SharedValue<number>;
}

type HeaderItem = CruiseDayData | {cruiseDay: 0; isAllDays: true};

/**
 * The cruise day picker above a schedule list. On tablet layouts the day chips are centered when they fit and scroll
 * horizontally, with edge shadows, when they do not.
 */
export const ScheduleHeaderView = (props: ScheduleHeaderViewProps) => {
  const {commonStyles} = useStyles();
  const {isTabletLayout} = useFormFactor();
  const {cruiseDays} = useCruise();
  const headerListRef = useRef<FlashListRef<HeaderItem>>(null);
  const hasCompletedInitialScroll = useRef(false);

  const {leftShadowOpacity, rightShadowOpacity, handleScroll} = useScrollShadow();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        view: {
          position: 'relative',
          ...commonStyles.flexRow,
          ...commonStyles.paddingVerticalSmall,
        },
        centeredRow: {
          ...commonStyles.flex,
          ...commonStyles.flexRow,
          ...commonStyles.justifyCenter,
        },
        centeredRowContent: {
          ...commonStyles.flexRow,
          ...commonStyles.paddingHorizontalSmall,
        },
      }),
    [commonStyles],
  );

  // Build header items array with optional "All Days" item
  const headerItems: HeaderItem[] = React.useMemo(() => {
    if (!cruiseDays) {
      return [];
    }
    if (props.enableAll) {
      return [{cruiseDay: 0, isAllDays: true}, ...cruiseDays];
    }
    return cruiseDays;
  }, [cruiseDays, props.enableAll]);

  // On wider layouts the chips usually all fit, in which case they are centered in a plain row
  // instead of left-justified in a scroller. The row is measured once per set of chips (their
  // size does not depend on which view shows them) and the scroller is the fallback when the
  // content is wider than the container. Phones always scroll, skipping the measurement.
  const [containerWidth, setContainerWidth] = useState(0);
  const [measuredContent, setMeasuredContent] = useState<{count: number; width: number} | undefined>(undefined);
  const contentWidth = measuredContent?.count === headerItems.length ? measuredContent.width : undefined;
  const useCenteredRow =
    isTabletLayout && (contentWidth === undefined || (containerWidth > 0 && contentWidth <= containerWidth));

  const handleContainerLayout = useCallback((event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  }, []);

  const handleContentLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setMeasuredContent({count: headerItems.length, width: event.nativeEvent.layout.width});
    },
    [headerItems.length],
  );

  // Calculate selected day - must be before early return per Rules of Hooks
  const safeSelectedDay = props.selectedCruiseDay ?? 1;

  // Used only when the caller has no pager to drive the highlight; snaps rather than crossfades.
  const internalSelectedDay = useSharedValue(props.selectedCruiseDay ?? 1);
  const liveSelectedDay = props.liveSelectedDay ?? internalSelectedDay;
  useEffect(() => {
    if (!props.liveSelectedDay) {
      internalSelectedDay.value = props.selectedCruiseDay ?? 1;
    }
  }, [props.selectedCruiseDay, props.liveSelectedDay, internalSelectedDay]);

  /**
   * Stable press handler shared by every chip, so the chips can be memoized. Reads the current
   * selection and callbacks from refs rather than closing over them, which would give this a new
   * identity on each render and defeat the memoization.
   */
  const latest = useRef({
    selectedCruiseDay: props.selectedCruiseDay,
    setCruiseDay: props.setCruiseDay,
    scrollToNow: props.scrollToNow,
  });
  useEffect(() => {
    latest.current = {
      selectedCruiseDay: props.selectedCruiseDay,
      setCruiseDay: props.setCruiseDay,
      scrollToNow: props.scrollToNow,
    };
  });

  const handleSelect = useCallback((cruiseDay: number) => {
    const {selectedCruiseDay, setCruiseDay, scrollToNow} = latest.current;
    if (cruiseDay === selectedCruiseDay && scrollToNow) {
      scrollToNow();
    } else {
      setCruiseDay(cruiseDay);
    }
  }, []);

  /**
   * Scroll the day-chip strip so the selected day is on screen.
   * All Days / first day snap to start (no left shadow); last day to end (no right shadow);
   * middle days are centered. Index is offset by 1 when the All Days chip is present.
   */
  const scrollHeaderToDay = useCallback(
    (day: number, animated: boolean) => {
      if (!headerListRef.current || !cruiseDays || cruiseDays.length === 0) {
        return;
      }

      const isAllDays = day === 0;
      const isFirstDay = day === 1;
      const isLastDay = day === cruiseDays.length;

      if (isAllDays || isFirstDay) {
        headerListRef.current.scrollToOffset({offset: 0, animated});
      } else if (isLastDay) {
        headerListRef.current.scrollToEnd({animated});
      } else {
        const indexOffset = props.enableAll ? 1 : 0;
        void headerListRef.current.scrollToIndex({
          index: day - 1 + indexOffset,
          viewPosition: 0.5,
          animated,
        });
      }
    },
    [cruiseDays, props.enableAll],
  );

  /**
   * Recenter whenever the selected day changes, including first layout and external
   * updates (shared ScheduleCruiseDayContext). First scroll is unanimated so the
   * header lands in place; later changes ease so a visible header still animates.
   *
   * Deliberately driven by the committed day rather than by liveSelectedDay: the highlight
   * should flip mid-drag, but the strip should hold still until the pager has locked in.
   * Recentering at the halfway crossing slides the chips out from under a finger that is still
   * dragging, and thrashes if the drag crosses back and forth over the midpoint.
   */
  useEffect(() => {
    if (!headerListRef.current || !cruiseDays || cruiseDays.length === 0) {
      return;
    }

    const animated = hasCompletedInitialScroll.current;
    const rafId = requestAnimationFrame(() => {
      scrollHeaderToDay(safeSelectedDay, animated);
      hasCompletedInitialScroll.current = true;
    });

    return () => cancelAnimationFrame(rafId);
  }, [safeSelectedDay, cruiseDays, scrollHeaderToDay, useCenteredRow]);

  const renderItem = useCallback(
    ({item}: {item: HeaderItem}) => {
      if ('isAllDays' in item && item.isAllDays) {
        return <ScheduleHeaderAllButton liveSelectedDay={liveSelectedDay} onSelect={handleSelect} />;
      }
      // TypeScript knows this is CruiseDayData after the above check
      const cruiseDayItem = item as CruiseDayData;
      return (
        <ScheduleHeaderDayButton cruiseDay={cruiseDayItem} liveSelectedDay={liveSelectedDay} onSelect={handleSelect} />
      );
    },
    [liveSelectedDay, handleSelect],
  );

  // Don't render if headerItems is not available yet
  if (headerItems.length === 0) {
    return null;
  }

  if (useCenteredRow) {
    return (
      <View style={styles.view} onLayout={handleContainerLayout}>
        <View style={styles.centeredRow}>
          <View style={styles.centeredRowContent} onLayout={handleContentLayout}>
            {headerItems.map(item => (
              <React.Fragment key={item.cruiseDay}>{renderItem({item})}</React.Fragment>
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.view} onLayout={handleContainerLayout}>
      <ScrollShadowView side={'left'} opacity={leftShadowOpacity} />
      <ScrollShadowView side={'right'} opacity={rightShadowOpacity} />

      <FlashList
        contentContainerStyle={commonStyles.paddingHorizontalSmall}
        ref={headerListRef}
        renderItem={renderItem}
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        data={headerItems}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      />
    </View>
  );
};
