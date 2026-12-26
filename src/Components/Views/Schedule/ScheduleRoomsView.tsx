import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, ScrollView, StyleSheet, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {Text, TouchableRipple} from 'react-native-paper';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from 'react-native-reanimated';

import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useDayPlanner} from '#src/Context/Contexts/DayPlannerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {useEventCacheReducer} from '#src/Hooks/Events/useEventCacheReducer';
import {useNowMinutesIntoDay} from '#src/Hooks/Events/useNowMinutesIntoDay';
import {useOpenScheduleItemID} from '#src/Hooks/Events/useOpenScheduleItemID';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  buildRoomRows,
  getFirstBlockMinutes,
  getRoomsInitialOffset,
  getRoomsOffsetToShow,
  type RoomBlock,
  type RoomRow,
} from '#src/Libraries/ScheduleRooms';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {getCruiseDayWindow, getMinutesIntoDay, getTimeSlots} from '#src/Libraries/Time/DayPlannerTime';
import type {EventData} from '#src/Structs/ControllerStructs';

/** Width in dp of an hour on the grid. */
const HOUR_WIDTH = 180;
const PIXELS_PER_MINUTE = HOUR_WIDTH / 60;
/** Width of the column of room names, which stays in view when the hours scroll. */
const ROOM_COLUMN_WIDTH = 160;
const HEADER_HEIGHT = 36;
const LANE_HEIGHT = 54;
const ROW_PADDING = 5;
const BLOCK_GAP = 2;
const BLOCK_RADIUS = 6;
/** What stays between a title that follows the hours and the end of its block, so there is room to read it. */
const TITLE_MIN_WIDTH = 160;
const MINUTES_PER_SLOT = 15;
const MS_PER_MINUTE = 60 * 1000;

interface ScheduleRoomsViewProps {
  /** The events of the day to show. */
  events: EventData[];
  /** The cruise day (1-indexed) to show. */
  cruiseDay: number;
  /** Gives the parent a function that scrolls the hours to now, for the day chip's "jump to now". Null when leaving. */
  onRegisterScrollToNow?: (scrollToNow: (() => void) | null) => void;
}

interface RoomBlockViewProps {
  block: RoomBlock<EventData>;
  backgroundColor: string;
  color: string;
  /** How far the hours have moved sideways, 0 or less. */
  translateX: SharedValue<number>;
  /** The event is open in the pane beside the grid. */
  isOpen: boolean;
  onPress: (event: EventData) => void;
}

/**
 * One event on its room's row: a block as wide as the event is long, in the card's own colour. The title follows the hours
 * along a block that starts off screen, so an event that runs all day can always be read.
 */
const RoomBlockViewInternal = ({block, backgroundColor, color, translateX, isOpen, onPress}: RoomBlockViewProps) => {
  const {commonStyles} = useStyles();
  const style = useMemo(
    () =>
      StyleSheet.create({
        block: {
          position: 'absolute',
          left: block.startMinutes * PIXELS_PER_MINUTE + BLOCK_GAP / 2,
          width: Math.max(28, (block.endMinutes - block.startMinutes) * PIXELS_PER_MINUTE - BLOCK_GAP),
          top: ROW_PADDING + block.lane * LANE_HEIGHT,
          height: LANE_HEIGHT - BLOCK_GAP * 2,
          borderRadius: BLOCK_RADIUS,
          backgroundColor,
          overflow: 'hidden',
        },
        content: {
          ...commonStyles.flex,
          paddingHorizontal: 8,
          paddingVertical: 4,
          justifyContent: 'center',
        },
        title: {
          ...commonStyles.bold,
          color,
        },
      }),
    [block.startMinutes, block.endMinutes, block.lane, backgroundColor, color, commonStyles],
  );
  const left = block.startMinutes * PIXELS_PER_MINUTE;
  const maxShift = Math.max(0, (block.endMinutes - block.startMinutes) * PIXELS_PER_MINUTE - TITLE_MIN_WIDTH);
  const titleStyle = useAnimatedStyle(() => ({
    paddingLeft: Math.min(maxShift, Math.max(0, -translateX.get() - left)),
  }));
  const handlePress = useCallback(() => onPress(block.item), [onPress, block.item]);
  return (
    <TouchableRipple style={style.block} onPress={handlePress} testID={`roomBlock-${block.item.eventID}`}>
      <>
        <View style={style.content}>
          <Animated.View style={titleStyle}>
            <Text style={style.title} variant={'labelLarge'} numberOfLines={2}>
              {block.item.title}
            </Text>
          </Animated.View>
        </View>
        {isOpen && <ScheduleItemHighlightView borderRadius={BLOCK_RADIUS} variant={'open'} />}
      </>
    </TouchableRipple>
  );
};

const RoomBlockView = memo(RoomBlockViewInternal);

/** A label at the top of an hour, in the header. */
const HourLabelView = memo(({label, minutes}: {label: string; minutes: number}) => {
  const {theme} = useAppTheme();
  const style = useMemo(
    () =>
      StyleSheet.create({
        label: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: minutes * PIXELS_PER_MINUTE,
          justifyContent: 'center',
          paddingLeft: 6,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderLeftColor: theme.colors.outline,
        },
      }),
    [minutes, theme.colors.outline],
  );
  return (
    <View style={style.label}>
      <Text variant={'labelLarge'}>{label}</Text>
    </View>
  );
});
HourLabelView.displayName = 'HourLabelView';

/** A line at the top of an hour, across the rows. */
const HourLineView = memo(({minutes}: {minutes: number}) => {
  const {theme} = useAppTheme();
  const style = useMemo(
    () =>
      StyleSheet.create({
        line: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: minutes * PIXELS_PER_MINUTE,
          width: StyleSheet.hairlineWidth,
          backgroundColor: theme.colors.outlineVariant,
        },
      }),
    [minutes, theme.colors.outlineVariant],
  );
  return <View style={style.line} />;
});
HourLineView.displayName = 'HourLineView';

/**
 * The line that marks the current time across the rows, as in the Day Planner. Mount it only for today: it runs a timer.
 */
const NowLineView = ({dayStart, dayEnd, cruiseDay}: {dayStart: Date; dayEnd: Date; cruiseDay: number}) => {
  const {theme} = useAppTheme();
  const minutes = useNowMinutesIntoDay(dayStart, dayEnd, cruiseDay);
  const style = useMemo(
    () =>
      StyleSheet.create({
        line: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: (minutes ?? 0) * PIXELS_PER_MINUTE,
          width: 2,
          backgroundColor: theme.colors.error,
        },
      }),
    [minutes, theme.colors.error],
  );
  return minutes === null ? null : <View style={style.line} testID={'roomsNowLine'} />;
};

interface RoomRowViewProps {
  room: RoomRow<EventData>;
  styles: {row: object; roomName: object; cells: object};
  movedStyle: object;
  translateX: SharedValue<number>;
  /** The ID, in lowercase, of the event open beside the grid, when it is in this room. */
  openEventID?: string;
  colorsFor: (event: EventData) => {backgroundColor: string; color: string};
  onBlockPress: (event: EventData) => void;
}

/**
 * One room: its name and deck, which stay put, and its blocks, which move with the hours. As tall as its lanes.
 */
const RoomRowViewInternal = ({
  room,
  styles,
  movedStyle,
  translateX,
  openEventID,
  colorsFor,
  onBlockPress,
}: RoomRowViewProps) => {
  const {commonStyles} = useStyles();
  // A least height and not a fixed one, so a room name on two lines makes its own row taller and no other.
  const rowStyle = useMemo(
    () => ({...styles.row, minHeight: room.lanes * LANE_HEIGHT + ROW_PADDING * 2}),
    [styles.row, room.lanes],
  );
  return (
    <View style={rowStyle}>
      <View style={styles.roomName}>
        <Text style={commonStyles.bold} variant={'bodyMedium'} numberOfLines={2}>
          {room.name}
        </Text>
        {room.deck ? (
          <Text variant={'bodySmall'} numberOfLines={1}>
            {room.deck}
          </Text>
        ) : null}
      </View>
      <View style={styles.cells}>
        <Animated.View style={movedStyle}>
          {room.blocks.map(block => {
            const {backgroundColor, color} = colorsFor(block.item);
            return (
              <RoomBlockView
                key={block.item.eventID}
                block={block}
                backgroundColor={backgroundColor}
                color={color}
                translateX={translateX}
                isOpen={block.item.eventID.toLowerCase() === openEventID}
                onPress={onBlockPress}
              />
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
};

const RoomRowView = memo(RoomRowViewInternal);

/**
 * The Rooms view: every event on a grid with the rooms down the side and the hours across the top. Overlapping events in
 * one room stack in lanes. It scrolls both ways while the room names and the hours stay in view, and opens near the
 * current time (today) or the first event (any other day).
 *
 * Sideways scrolling is a pan gesture moving the hours, not a nested horizontal ScrollView: nested ScrollViews each
 * lock to one axis, so a diagonal drag could move only one. The pan runs alongside the native vertical scroll, as it
 * does in the Day Planner. The room names sit outside the moved part, and the hours are outside the vertical scroll.
 */
export const ScheduleRoomsView = ({events, cruiseDay, onRegisterScrollToNow}: ScheduleRoomsViewProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const openItemID = useOpenScheduleItemID();
  const {startDate, endDate, adjustedCruiseDayToday} = useCruise();
  const {dayBoundaryHour} = useServerProfile();
  const {zones} = useTimeZone();
  const {primeEventDetail} = useEventCacheReducer();
  const {getDayPlannerColor, getBackgroundColor, getTextColor} = useDayPlanner();
  const [viewportWidth, setViewportWidth] = useState(0);

  const {dayStart, dayEnd} = useMemo(
    () => getCruiseDayWindow(startDate, cruiseDay, dayBoundaryHour, zones),
    [startDate, cruiseDay, dayBoundaryHour, zones],
  );
  const totalMinutes = Math.round((dayEnd.getTime() - dayStart.getTime()) / MS_PER_MINUTE);
  const contentWidth = totalMinutes * PIXELS_PER_MINUTE;

  const rooms = useMemo(() => buildRoomRows(events, dayStart, dayEnd), [events, dayStart, dayEnd]);

  // Labels at the top of an hour on the ship's clocks, at the minute they fall on. Zone changes inside the day are the
  // time slots' business (see getTimeSlots), not this view's.
  const hourMarks = useMemo(
    () =>
      getTimeSlots(dayStart, zones, Math.floor(totalMinutes / MINUTES_PER_SLOT), MINUTES_PER_SLOT)
        .map((slot, index) => ({slot, minutes: index * MINUTES_PER_SLOT}))
        .filter(({slot}) => slot.hourLabel !== ''),
    [dayStart, zones, totalMinutes],
  );

  /** The minute of the day to open on: now, mapped onto this day, or the day's first event. */
  const getFocusMinutes = useCallback((): number => {
    const {instant} = getApparentNow({now: getCorrectedNow(), startDate, endDate, zones, dayBoundaryHour, cruiseDay});
    const nowMinutes = getMinutesIntoDay(dayStart, dayEnd, instant);
    if (cruiseDay === adjustedCruiseDayToday && nowMinutes !== null) {
      return nowMinutes;
    }
    return getFirstBlockMinutes(rooms) ?? nowMinutes ?? 0;
  }, [startDate, endDate, zones, dayBoundaryHour, cruiseDay, dayStart, dayEnd, adjustedCruiseDayToday, rooms]);

  const viewportForHours = Math.max(0, viewportWidth - ROOM_COLUMN_WIDTH);
  const minTranslateX = Math.min(0, viewportForHours - contentWidth);
  const translateX = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const minTranslate = useSharedValue(0);

  useEffect(() => {
    minTranslate.set(minTranslateX);
  }, [minTranslateX, minTranslate]);

  const scrollToNow = useCallback(() => {
    const offset = getRoomsInitialOffset({
      minutes: getFocusMinutes(),
      pixelsPerMinute: PIXELS_PER_MINUTE,
      viewportWidth: viewportForHours,
      contentWidth,
    });
    cancelAnimation(translateX);
    translateX.set(withTiming(-offset, {duration: 300}));
  }, [getFocusMinutes, viewportForHours, contentWidth, translateX]);

  useEffect(() => {
    onRegisterScrollToNow?.(scrollToNow);
    return () => onRegisterScrollToNow?.(null);
  }, [onRegisterScrollToNow, scrollToNow]);

  // Open on the focus once the hours have a width, and again for a different day. A later resize only keeps the hours
  // in bounds, so rotating does not throw the reader back to now.
  const [positionedDay, setPositionedDay] = useState<number | undefined>(undefined);
  useEffect(() => {
    // Nothing to focus on until the events have arrived; opening before then would settle on the start of the day.
    if (viewportForHours <= 0 || rooms.length === 0 || positionedDay === cruiseDay) {
      return;
    }
    translateX.set(
      -getRoomsInitialOffset({
        minutes: getFocusMinutes(),
        pixelsPerMinute: PIXELS_PER_MINUTE,
        viewportWidth: viewportForHours,
        contentWidth,
      }),
    );
    setPositionedDay(cruiseDay);
  }, [viewportForHours, rooms.length, positionedDay, cruiseDay, getFocusMinutes, contentWidth, translateX]);
  useEffect(() => {
    if (translateX.get() < minTranslateX) {
      translateX.set(minTranslateX);
    }
  }, [minTranslateX, translateX]);

  // The pane that opens beside the grid can cover the block that was just tapped, so the hours move to keep it in view.
  // Only a new open event or a new width does it, not new data.
  const openBlockRef = useRef<RoomBlock<EventData> | undefined>(undefined);
  useEffect(() => {
    openBlockRef.current = rooms
      .flatMap(room => room.blocks)
      .find(block => block.item.eventID.toLowerCase() === openItemID);
  });
  useEffect(() => {
    if (!openItemID || !openBlockRef.current || viewportForHours <= 0) {
      return;
    }
    const offset = -translateX.get();
    const wanted = getRoomsOffsetToShow({
      offset,
      block: openBlockRef.current,
      pixelsPerMinute: PIXELS_PER_MINUTE,
      viewportWidth: viewportForHours,
    });
    if (wanted !== offset) {
      cancelAnimation(translateX);
      translateX.set(withTiming(-wanted, {duration: 300}));
    }
  }, [openItemID, viewportForHours, translateX]);

  const verticalScrollGesture = useMemo(() => Gesture.Native(), []);
  const horizontalPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .simultaneousWithExternalGesture(verticalScrollGesture)
        .onBegin(() => {
          cancelAnimation(translateX);
        })
        .onStart(() => {
          panStartX.set(translateX.get());
        })
        .onUpdate(event => {
          translateX.set(Math.min(0, Math.max(minTranslate.get(), panStartX.get() + event.translationX)));
        })
        .onEnd(event => {
          // The fling's glide is part of the drag, so it ignores reduced motion (see the Day Planner timeline).
          translateX.set(
            withDecay({velocity: event.velocityX, clamp: [minTranslate.get(), 0], reduceMotion: ReduceMotion.Never}),
          );
        }),
    [verticalScrollGesture, translateX, panStartX, minTranslate],
  );

  const movedStyle = useAnimatedStyle(() => ({
    // Pinned to the edges of what holds it. A height in percent would make a row as tall as the screen.
    position: 'absolute' as const,
    top: 0,
    bottom: 0,
    left: 0,
    width: contentWidth,
    transform: [{translateX: translateX.get()}],
  }));

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setViewportWidth(event.nativeEvent.layout.width);
  }, []);

  const handleBlockPress = useCallback(
    (event: EventData) => {
      primeEventDetail(event);
      openPath(AppPaths.event(event.eventID));
    },
    [openPath, primeEventDetail],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          ...commonStyles.flexRow,
          height: HEADER_HEIGHT,
          backgroundColor: theme.colors.surfaceVariant,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.outline,
        },
        corner: {
          width: ROOM_COLUMN_WIDTH,
          justifyContent: 'center',
          paddingHorizontal: 12,
        },
        clip: {
          ...commonStyles.flex,
          overflow: 'hidden',
        },
        row: {
          ...commonStyles.flexRow,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.colors.outline,
        },
        roomName: {
          width: ROOM_COLUMN_WIDTH,
          paddingHorizontal: 12,
          paddingVertical: ROW_PADDING + 4,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: theme.colors.outline,
          backgroundColor: theme.colors.background,
          zIndex: 2,
        },
        cells: {
          ...commonStyles.flex,
          overflow: 'hidden',
        },
        hourLines: {
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          left: ROOM_COLUMN_WIDTH,
        },
        empty: {
          ...commonStyles.paddingHorizontal,
          ...commonStyles.paddingVertical,
        },
      }),
    [commonStyles, theme.colors],
  );

  const colorsFor = useCallback(
    (event: EventData) => {
      const color = getDayPlannerColor({type: 'event', title: event.title, eventType: event.eventType});
      return {backgroundColor: getBackgroundColor(color, theme.colors), color: getTextColor(color, theme.colors)};
    },
    [getDayPlannerColor, getBackgroundColor, getTextColor, theme.colors],
  );

  return (
    <View style={commonStyles.flex} onLayout={handleLayout}>
      <CappedTextScope>
        <View style={styles.header}>
          <View style={styles.corner}>
            <Text style={commonStyles.bold} variant={'labelLarge'}>
              {`${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`}
            </Text>
          </View>
          <View style={styles.clip}>
            <Animated.View style={movedStyle}>
              {hourMarks.map(({slot, minutes}) => (
                <HourLabelView key={minutes} label={slot.hourLabel} minutes={minutes} />
              ))}
            </Animated.View>
          </View>
        </View>
        {rooms.length === 0 ? (
          <View style={styles.empty}>
            <Text>No events with a room on this day.</Text>
          </View>
        ) : (
          <GestureDetector gesture={verticalScrollGesture}>
            <ScrollView scrollsToTop={false} showsVerticalScrollIndicator={false}>
              <GestureDetector gesture={horizontalPanGesture}>
                <View>
                  {/* Hour lines and the now line, once for the whole grid and not once per room. They are behind the rows' blocks. */}
                  <View pointerEvents={'none'} style={styles.hourLines}>
                    <Animated.View style={movedStyle}>
                      {hourMarks.map(({minutes}) => (
                        <HourLineView key={minutes} minutes={minutes} />
                      ))}
                      {cruiseDay === adjustedCruiseDayToday && (
                        <NowLineView dayStart={dayStart} dayEnd={dayEnd} cruiseDay={cruiseDay} />
                      )}
                    </Animated.View>
                  </View>
                  {rooms.map(room => (
                    <RoomRowView
                      key={room.key}
                      room={room}
                      styles={styles}
                      movedStyle={movedStyle}
                      translateX={translateX}
                      openEventID={
                        room.blocks.some(block => block.item.eventID.toLowerCase() === openItemID)
                          ? openItemID
                          : undefined
                      }
                      colorsFor={colorsFor}
                      onBlockPress={handleBlockPress}
                    />
                  ))}
                </View>
              </GestureDetector>
            </ScrollView>
          </GestureDetector>
        )}
      </CappedTextScope>
    </View>
  );
};
