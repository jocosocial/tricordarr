import React, {type MutableRefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {Pressable, type ScrollViewInstance, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {ActivityIndicator, Card, IconButton, Text} from 'react-native-paper';

import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {DayPlannerTimelineView} from '#src/Components/Views/Schedule/DayPlannerTimelineView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useDayPlanner} from '#src/Context/Contexts/DayPlannerContext';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {
  getTodayPlannerNeighborDay,
  getTodayPlannerNow,
  getTodayPlannerWindow,
  TODAY_PLANNER_NOW_LINE_OFFSET,
  TODAY_PLANNER_VIEWPORT_HEIGHT,
} from '#src/Libraries/TodayPlanner';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useEventsQuery} from '#src/Queries/Events/EventQueries';
import {useLfgListQuery, usePersonalEventsQuery} from '#src/Queries/Fez/FezQueries';
import type {DayPlannerItem} from '#src/Types/DayPlanner';

interface TodayPlannerViewProps {
  /**
   * Filled with a function that refetches the planner's queries, so the Today screen's pull-to-refresh can include
   * them. It is a ref because the queries depend on the cruise day computed in here.
   */
  refetchRef: MutableRefObject<(() => Promise<unknown>) | null>;
}

interface TodayPlannerViewInnerProps extends TodayPlannerViewProps {
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * A small, non-scrolling Day Planner of the user's own day: a fixed 3-hour window that slides with the clock, with
 * "now" a third of the way down, in a Today card. Tapping an empty window opens the full Day Planner.
 */
const TodayPlannerViewInner = ({refetchRef, onDismiss}: TodayPlannerViewInnerProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults, rgbToTransparent} = useStyles();
  const commonNavigation = useCommonStack();
  const {buildDayPlannerItems} = useDayPlanner();
  const {tzAtTime} = useTimeZone();
  const {appConfig} = useConfig();
  const {startDate, endDate, cruiseLength} = useCruise();
  const {portTimeZoneID} = useServerProfile();
  const lateDayFlip = appConfig.schedule.enableLateDayFlip;
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const hasPositioned = useRef(false);

  // Ticks every minute, which is what slides the window. The window is built around the apparent time on the
  // cruise week (see getTodayPlannerNow), so it also works off season.
  const realNow = useDateTime('minute');
  const {
    apparentNow,
    cruiseDay,
    dayStart: cruiseDayStart,
    timeZoneID,
  } = getTodayPlannerNow(realNow, startDate, endDate, tzAtTime, {lateDayFlip, portTimeZoneID});
  const {windowStart, windowEnd, timelineStart, timelineEnd, scrollOffset} = getTodayPlannerWindow(
    apparentNow,
    timeZoneID,
  );
  const windowStartMs = windowStart.getTime();
  const windowEndMs = windowEnd.getTime();
  const timelineStartMs = timelineStart.getTime();
  const timelineEndMs = timelineEnd.getTime();

  // The window can cross the day flip. Load the neighboring day too and merge. The API's per-day windows overlap,
  // so an item near the flip can come back from either; items are deduped by id.
  const neighborDay = getTodayPlannerNeighborDay({windowStart, windowEnd}, cruiseDayStart, cruiseDay, cruiseLength);
  const hasSecondDay = neighborDay !== null;
  const secondDay = neighborDay ?? cruiseDay;

  const {
    data: eventsA,
    isLoading: isEventsALoading,
    refetch: refetchEventsA,
  } = useEventsQuery({cruiseDay, dayplanner: true});
  const {
    data: lfgA,
    isLoading: isLfgALoading,
    isFetchingNextPage: isLfgAFetchingNext,
    hasNextPage: lfgAHasNext,
    fetchNextPage: fetchLfgANext,
    refetch: refetchLfgA,
  } = useLfgListQuery({cruiseDay: cruiseDay - 1, endpoint: 'joined', hidePast: false});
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
  } = useEventsQuery({cruiseDay: secondDay, dayplanner: true, options: {enabled: hasSecondDay}});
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
    options: {enabled: hasSecondDay},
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
    if (lfgAHasNext && !isLfgAFetchingNext) {
      void fetchLfgANext();
    }
    if (personalAHasNext && !isPersonalAFetchingNext) {
      void fetchPersonalANext();
    }
    if (lfgBHasNext && !isLfgBFetchingNext) {
      void fetchLfgBNext();
    }
    if (personalBHasNext && !isPersonalBFetchingNext) {
      void fetchPersonalBNext();
    }
  }, [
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
      const refetches = [refetchEventsA(), refetchLfgA(), refetchPersonalA()];
      if (hasSecondDay) {
        refetches.push(refetchEventsB(), refetchLfgB(), refetchPersonalB());
      }
      await Promise.all(refetches);
    };
    return () => {
      refetchRef.current = null;
    };
  }, [
    refetchRef,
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
    const merged: DayPlannerItem[] = [
      ...buildDayPlannerItems(eventsA, lfgA, personalA),
      ...(hasSecondDay ? buildDayPlannerItems(eventsB, lfgB, personalB) : []),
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

  const isWindowEmpty = useMemo(
    () => !items.some(item => item.endTime.getTime() > windowStartMs && item.startTime.getTime() < windowEndMs),
    [items, windowStartMs, windowEndMs],
  );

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
    commonNavigation.push(CommonStackComponents.scheduleDayPlannerScreen, {
      cruiseDay,
    });
  }, [commonNavigation, cruiseDay]);

  const getRight = useCallback(
    () =>
      onDismiss ? (
        <IconButton icon={AppIcons.dismissCard} onPress={onDismiss} testID={'todayDayPlannerCardDismiss'} />
      ) : null,
    [onDismiss],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Full-width viewport: no side padding between the card edge and the timeline.
        card: {
          backgroundColor: theme.colors.elevation.level1,
          overflow: 'hidden',
        },
        content: {
          ...commonStyles.marginBottomSmall,
          paddingHorizontal: 0,
        },
        title: {
          ...commonStyles.bold,
        },
        // Clips the timeline to rounded corners, on the card's own surface color.
        viewport: {
          backgroundColor: theme.colors.elevation.level1,
          height: TODAY_PLANNER_VIEWPORT_HEIGHT,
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
          top: TODAY_PLANNER_NOW_LINE_OFFSET,
          height: 2,
          backgroundColor: theme.colors.error,
        },
        emptyOverlay: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          top: TODAY_PLANNER_NOW_LINE_OFFSET,
          ...commonStyles.paddingHorizontal,
          justifyContent: 'center',
          alignItems: 'center',
        },
        emptyText: {
          textAlign: 'center',
          color: theme.colors.onSurfaceVariant,
        },
        loading: {
          backgroundColor: theme.colors.elevation.level1,
          borderRadius: theme.roundness * 3,
          height: TODAY_PLANNER_VIEWPORT_HEIGHT,
          justifyContent: 'center',
        },
      }),
    [theme, commonStyles, styleDefaults],
  );
  const surfaceColor = theme.colors.elevation.level1;

  return (
    <PaddedContentView>
      <Card style={styles.card} onPress={openDayPlanner}>
        <Card.Title title={'Planner'} titleStyle={styles.title} right={getRight} />
        <Card.Content style={styles.content}>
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
                timeZoneID={timeZoneID}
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
              {isWindowEmpty && (
                <Pressable style={styles.emptyOverlay} onPress={openDayPlanner}>
                  <Text style={styles.emptyText}>Nothing planned in the next 3 hours</Text>
                </Pressable>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    </PaddedContentView>
  );
};

/**
 * The Today screen's planner card. Renders nothing, and runs no queries, unless the user is logged in and not in
 * pre-registration. Off season it shows the same time of day on the matching day of the cruise week.
 */
export const TodayPlannerView = ({refetchRef}: TodayPlannerViewProps) => {
  const {isLoggedIn} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const {getIsDisabled} = useFeature();
  const {visible, canDismiss, dismiss} = useTodayCard('dayPlanner');

  if (!isLoggedIn || preRegistrationMode || getIsDisabled(SwiftarrFeature.personalevents) || !visible) {
    return null;
  }

  return <TodayPlannerViewInner refetchRef={refetchRef} onDismiss={canDismiss ? dismiss : undefined} />;
};
