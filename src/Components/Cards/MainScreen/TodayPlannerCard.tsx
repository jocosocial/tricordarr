import React, {type MutableRefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {type ScrollViewInstance, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {ActivityIndicator} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {DayPlannerTimelineView} from '#src/Components/Views/Schedule/DayPlannerTimelineView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useDayPlanner} from '#src/Context/Contexts/DayPlannerContext';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useDayPlannerMetrics} from '#src/Hooks/Events/useDayPlannerMetrics';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import useDateTime from '#src/Libraries/DateTime';
import {
  getTodayPlannerNeighborDay,
  getTodayPlannerNow,
  getTodayPlannerNowLineOffset,
  getTodayPlannerViewportHeight,
  getTodayPlannerWindow,
  TODAY_PLANNER_HOURS_AFTER,
  TODAY_PLANNER_TABLET_HOURS_AFTER,
} from '#src/Libraries/TodayPlanner';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {useLfgListQuery, usePersonalEventsQuery} from '#src/Queries/Fez/FezQueries';
import type {DayPlannerItem} from '#src/Types/DayPlanner';

interface TodayPlannerCardProps {
  /**
   * Filled with a function that refetches the planner's queries, so the Today screen's pull-to-refresh can include
   * them. It is a ref because the queries depend on the cruise day computed in here.
   */
  refetchRef: MutableRefObject<(() => Promise<unknown>) | null>;
}

interface TodayPlannerCardInnerProps extends TodayPlannerCardProps {
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * A small, non-scrolling Day Planner of the user's own day: a window of a few hours (longer on a tablet) that slides
 * with the clock, with one hour above "now", in a Today card. Only the header opens the full Day Planner; the card background does nothing, so stray taps between items are harmless.
 */
const TodayPlannerCardInner = ({refetchRef, onDismiss}: TodayPlannerCardInnerProps) => {
  const {theme} = useAppTheme();
  const {styleDefaults, rgbToTransparent} = useStyles();
  const openPath = useOpenPath();
  const {buildDayPlannerItems} = useDayPlanner();
  const {zones} = useTimeZone();
  const metrics = useDayPlannerMetrics();
  const {isTabletLayout} = useFormFactor();
  const hoursAfter = isTabletLayout ? TODAY_PLANNER_TABLET_HOURS_AFTER : TODAY_PLANNER_HOURS_AFTER;
  const viewportHeight = getTodayPlannerViewportHeight(metrics.rowHeight, hoursAfter);
  const nowLineOffset = getTodayPlannerNowLineOffset(metrics.rowHeight);
  const {startDate, endDate, cruiseLength} = useCruise();
  const {dayBoundaryHour} = useServerProfile();
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const hasPositioned = useRef(false);

  // Ticks every minute, which is what slides the window. The window is built around the apparent time on the
  // cruise week (see getTodayPlannerNow), so it also works off season.
  const realNow = useDateTime('minute');
  const {
    apparentNow,
    cruiseDay,
    dayStart: cruiseDayStart,
    dayEnd: cruiseDayEnd,
    timeZoneID,
  } = getTodayPlannerNow(realNow, startDate, endDate, zones, {dayBoundaryHour});
  const {windowStart, windowEnd, timelineStart, timelineEnd, scrollOffset} = getTodayPlannerWindow(
    apparentNow,
    timeZoneID,
    metrics.rowHeight,
    hoursAfter,
  );
  const timelineStartMs = timelineStart.getTime();
  const timelineEndMs = timelineEnd.getTime();

  // The window can cross the day flip. Load the neighboring day too and merge. The API's per-day windows overlap,
  // so an item near the flip can come back from either; items are deduped by id.
  const neighborDay = getTodayPlannerNeighborDay(
    {windowStart, windowEnd},
    cruiseDayStart,
    cruiseDayEnd,
    cruiseDay,
    cruiseLength,
  );
  const hasSecondDay = neighborDay !== null;
  const secondDay = neighborDay ?? cruiseDay;
  // The card's own feature is private events, which decides whether it shows at all.
  const {getIsDisabled} = useFeature();
  const eventsEnabled = !getIsDisabled(SwiftarrFeature.schedule);
  const lfgsEnabled = !getIsDisabled(SwiftarrFeature.friendlyfez);

  const {
    data: eventsA,
    isLoading: isEventsALoading,
    refetch: refetchEventsA,
  } = useEventsQuery({cruiseDay, dayplanner: true, options: {enabled: eventsEnabled}});
  const {
    data: lfgA,
    isLoading: isLfgALoading,
    isFetchingNextPage: isLfgAFetchingNext,
    hasNextPage: lfgAHasNext,
    fetchNextPage: fetchLfgANext,
    refetch: refetchLfgA,
  } = useLfgListQuery({
    cruiseDay: cruiseDay - 1,
    endpoint: 'joined',
    hidePast: false,
    options: {enabled: lfgsEnabled},
  });
  const {
    data: personalA,
    isLoading: isPersonalALoading,
    isFetchingNextPage: isPersonalAFetchingNext,
    hasNextPage: personalAHasNext,
    fetchNextPage: fetchPersonalANext,
    refetch: refetchPersonalA,
  } = usePersonalEventsQuery({cruiseDay: cruiseDay - 1, endpoint: 'joined', hidePast: false});

  const {
    data: eventsB,
    isLoading: isEventsBLoading,
    refetch: refetchEventsB,
  } = useEventsQuery({cruiseDay: secondDay, dayplanner: true, options: {enabled: hasSecondDay && eventsEnabled}});
  const {
    data: lfgB,
    isLoading: isLfgBLoading,
    isFetchingNextPage: isLfgBFetchingNext,
    hasNextPage: lfgBHasNext,
    fetchNextPage: fetchLfgBNext,
    refetch: refetchLfgB,
  } = useLfgListQuery({
    cruiseDay: secondDay - 1,
    endpoint: 'joined',
    hidePast: false,
    options: {enabled: hasSecondDay && lfgsEnabled},
  });
  const {
    data: personalB,
    isLoading: isPersonalBLoading,
    isFetchingNextPage: isPersonalBFetchingNext,
    hasNextPage: personalBHasNext,
    fetchNextPage: fetchPersonalBNext,
    refetch: refetchPersonalB,
  } = usePersonalEventsQuery({
    cruiseDay: secondDay - 1,
    endpoint: 'joined',
    hidePast: false,
    options: {enabled: hasSecondDay},
  });

  // Fez lists are paginated; the planner needs all of them, same as the Day Planner page.
  useEffect(() => {
    if (lfgsEnabled && lfgAHasNext && !isLfgAFetchingNext) {
      void fetchLfgANext();
    }
    if (personalAHasNext && !isPersonalAFetchingNext) {
      void fetchPersonalANext();
    }
    if (lfgsEnabled && lfgBHasNext && !isLfgBFetchingNext) {
      void fetchLfgBNext();
    }
    if (personalBHasNext && !isPersonalBFetchingNext) {
      void fetchPersonalBNext();
    }
  }, [
    lfgsEnabled,
    lfgAHasNext,
    isLfgAFetchingNext,
    fetchLfgANext,
    personalAHasNext,
    isPersonalAFetchingNext,
    fetchPersonalANext,
    lfgBHasNext,
    isLfgBFetchingNext,
    fetchLfgBNext,
    personalBHasNext,
    isPersonalBFetchingNext,
    fetchPersonalBNext,
  ]);

  // Disabled queries report isLoading=false, so the second day only counts while it is in use.
  const isLoading =
    isEventsALoading ||
    isLfgALoading ||
    isPersonalALoading ||
    (hasSecondDay && (isEventsBLoading || isLfgBLoading || isPersonalBLoading));

  useEffect(() => {
    refetchRef.current = async () => {
      // A refetch ignores `enabled`, so this leaves out the queries that are off.
      await Promise.all([
        eventsEnabled && refetchEventsA(),
        lfgsEnabled && refetchLfgA(),
        refetchPersonalA(),
        hasSecondDay && eventsEnabled && refetchEventsB(),
        hasSecondDay && lfgsEnabled && refetchLfgB(),
        hasSecondDay && refetchPersonalB(),
      ]);
    };
    return () => {
      refetchRef.current = null;
    };
  }, [
    refetchRef,
    eventsEnabled,
    lfgsEnabled,
    hasSecondDay,
    refetchEventsA,
    refetchLfgA,
    refetchPersonalA,
    refetchEventsB,
    refetchLfgB,
    refetchPersonalB,
  ]);

  // Items from both days, deduped by id, and trimmed to the hours the timeline spans.
  const items = useMemo(() => {
    const buildDay = (events: typeof eventsA, lfgs: typeof lfgA, personal: typeof personalA) =>
      buildDayPlannerItems(eventsEnabled ? events : undefined, lfgsEnabled ? lfgs : undefined, personal);
    const merged: DayPlannerItem[] = [
      ...buildDay(eventsA, lfgA, personalA),
      ...(hasSecondDay ? buildDay(eventsB, lfgB, personalB) : []),
    ];
    const seenIds = new Set<string>();
    return merged
      .filter(item => {
        if (seenIds.has(item.id)) {
          return false;
        }
        seenIds.add(item.id);
        return item.endTime.getTime() > timelineStartMs && item.startTime.getTime() < timelineEndMs;
      })
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [
    buildDayPlannerItems,
    eventsEnabled,
    lfgsEnabled,
    eventsA,
    lfgA,
    personalA,
    eventsB,
    lfgB,
    personalB,
    hasSecondDay,
    timelineStartMs,
    timelineEndMs,
  ]);

  // Slides the timeline so windowStart is at the top of the viewport. Layout effect so a new hour's content and its
  // reset offset land in the same frame. The first positioning is repeated a frame later because the ScrollView may
  // not have its content laid out when it first mounts.
  useLayoutEffect(() => {
    if (isLoading) {
      return;
    }
    scrollViewRef.current?.scrollTo({y: scrollOffset, animated: false});
    if (!hasPositioned.current) {
      hasPositioned.current = true;
      const rafId = requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({y: scrollOffset, animated: false});
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [isLoading, scrollOffset, timelineStart]);

  const openDayPlanner = useCallback(() => {
    openPath(AppPaths.scheduleDayPlanner({cruiseDay}));
  }, [cruiseDay, openPath]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Clips the timeline to rounded corners, on the card's own surface color.
        viewport: {
          backgroundColor: theme.colors.elevation.level1,
          height: viewportHeight,
          overflow: 'hidden',
          borderRadius: theme.roundness * 3,
        },
        // Small fades into the card surface so cut-off items do not end abruptly at the viewport edges.
        fadeTop: {
          position: 'absolute',
          left: 0,
          right: 0,
          height: styleDefaults.marginSize,
          top: 0,
        },
        fadeBottom: {
          position: 'absolute',
          left: 0,
          right: 0,
          height: styleDefaults.marginSize,
          bottom: 0,
        },
        nowLine: {
          position: 'absolute',
          left: 0,
          right: 0,
          top: nowLineOffset,
          height: 2,
          backgroundColor: theme.colors.error,
        },
        loading: {
          backgroundColor: theme.colors.elevation.level1,
          borderRadius: theme.roundness * 3,
          height: viewportHeight,
          justifyContent: 'center',
        },
      }),
    [theme, styleDefaults, viewportHeight, nowLineOffset],
  );
  const surfaceColor = theme.colors.elevation.level1;

  return (
    <TodayCard
      title={'Planner'}
      onHeaderPress={openDayPlanner}
      onDismiss={onDismiss}
      dismissTestID={'todayDayPlannerCardDismiss'}
      contentInset={false}>
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size={'large'} />
        </View>
      ) : (
        <View style={styles.viewport}>
          {/* Not user-scrollable so it does not fight the Today screen's own scrolling. Positioned from the clock. */}
          <DayPlannerTimelineView
            ref={scrollViewRef}
            items={items}
            dayStart={timelineStart}
            dayEnd={timelineEnd}
            scrollEnabled={false}
            showTimelineWhenEmpty={true}
            backgroundColor={theme.colors.elevation.level1}
          />
          <LinearGradient
            colors={[surfaceColor, rgbToTransparent(surfaceColor)]}
            pointerEvents={'none'}
            style={styles.fadeTop}
          />
          <LinearGradient
            colors={[rgbToTransparent(surfaceColor), surfaceColor]}
            pointerEvents={'none'}
            style={styles.fadeBottom}
          />
          <View style={styles.nowLine} pointerEvents={'none'} />
        </View>
      )}
    </TodayCard>
  );
};

/**
 * The Today screen's planner card. Renders nothing, and runs no queries, unless the user is logged in and not in
 * pre-registration. Off season it shows the same time of day on the matching day of the cruise week.
 */
export const TodayPlannerCard = ({refetchRef}: TodayPlannerCardProps) => {
  const shown = useTodayCardsShownContext()?.planner;

  if (!shown) {
    return null;
  }

  return <TodayPlannerCardInner refetchRef={refetchRef} onDismiss={shown.canDismiss ? shown.dismiss : undefined} />;
};
