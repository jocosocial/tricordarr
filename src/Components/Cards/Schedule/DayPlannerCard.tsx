import React, {useMemo} from 'react';
import {type GestureResponderEvent, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {Text, TouchableRipple} from 'react-native-paper';

import {ScheduleItemStatusBadge} from '#src/Components/Badges/ScheduleItemStatusBadge';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {
  COMPACT_THEME_DURATION_MINUTES,
  COMPACT_THEME_FADE_MINUTES,
  useDayPlanner,
} from '#src/Context/Contexts/DayPlannerContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useDayPlannerMetrics} from '#src/Hooks/Events/useDayPlannerMetrics';
import type {DayPlannerItemWithLayout} from '#src/Types/DayPlanner';

const COMPACT_THEME_FADE_START = 1 - COMPACT_THEME_FADE_MINUTES / COMPACT_THEME_DURATION_MINUTES;

type DayPlannerCardContentLevel = 'titleOnly' | 'titleAndLocation';

interface DayPlannerCardProps {
  item: DayPlannerItemWithLayout;
  onPress?: () => void;
  /** Receives the touch event so the caller can anchor a menu at the press location. */
  onLongPress?: (event: GestureResponderEvent) => void;
  /** Draws a red border around the card, matching the ship map's location highlight. */
  highlighted?: boolean;
  /** Draws a border around the card, for the item open in the pane beside the timeline. */
  isOpen?: boolean;
}

// Layout constants for the day planner card
// With 15-min rows at 25px: 30min=50px, 45min=75px, 60min=100px
const LAYOUT = {
  // Line heights used for calculating available space
  lineHeights: {
    title: 22,
    location: 18,
  },
  // Padding inside the card (4px padding + 2px vertical container padding × 2 + some margin)
  cardPadding: 10,
} as const;

// Static styles that don't change per-card
const staticStyles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    padding: 4,
  },
});

export const DayPlannerCard = ({item, onPress, onLongPress, highlighted, isOpen}: DayPlannerCardProps) => {
  const {theme} = useAppTheme();
  const {rgbToTransparent} = useStyles();
  const {hasShutternaut, hasShutternautManager} = useRoles();
  const {getBackgroundColor, getTextColor} = useDayPlanner();
  const metrics = useDayPlannerMetrics();

  const showPhotographerIcon = useMemo(
    () =>
      item.type === 'event' && hasShutternaut === true && item.eventData?.shutternautData?.userIsPhotographer === true,
    [item.type, item.eventData?.shutternautData?.userIsPhotographer, hasShutternaut],
  );

  const showNeedsPhotographerIcon = useMemo(
    () =>
      item.type === 'event' &&
      (hasShutternaut === true || hasShutternautManager === true) &&
      item.eventData?.shutternautData?.needsPhotographer === true,
    [item.type, item.eventData?.shutternautData?.needsPhotographer, hasShutternaut, hasShutternautManager],
  );

  // Colors must be derived at render time because they depend on both the item's
  // color category (event type, LFG, personal, team events) and the current theme.
  const backgroundColor = getBackgroundColor(item.color, theme.colors);
  const textColor = getTextColor(item.color, theme.colors);

  // Calculate width based on column position
  const columnWidth = 100 / item.totalColumns;
  const leftPosition = item.columnIndex * columnWidth;

  // Determine what content to show based on available height
  const contentLevel = useMemo((): DayPlannerCardContentLevel => {
    // Height needed to show title + location - allows 30min events to show location
    if (item.height >= metrics.cardHeightThresholds.titleAndLocation) {
      return 'titleAndLocation'; // Show title and location
    } else {
      return 'titleOnly'; // Show only the title
    }
  }, [item.height, metrics.cardHeightThresholds.titleAndLocation]);

  // Calculate how many lines the title can have based on available space
  const titleLines = useMemo(() => {
    const availableHeight = item.height - LAYOUT.cardPadding * metrics.scale;
    if (contentLevel === 'titleOnly') {
      // Use all available space for title when that's all we're showing
      return Math.max(1, Math.floor(availableHeight / (LAYOUT.lineHeights.title * metrics.scale)));
    }
    // titleAndLocation: reserve two lines for location when present, else use all space for title
    const spaceForTitle = item.location
      ? availableHeight - 2 * LAYOUT.lineHeights.location * metrics.scale
      : availableHeight;
    return Math.max(1, Math.floor(spaceForTitle / (LAYOUT.lineHeights.title * metrics.scale)));
  }, [contentLevel, item.height, item.location, metrics.scale]);

  // Calculate how many lines the location can have based on remaining space
  const locationLines = useMemo(() => {
    if (contentLevel !== 'titleAndLocation' || !item.location) {
      return 0;
    }
    // Calculate space used by title
    const titleSpace = titleLines * LAYOUT.lineHeights.title * metrics.scale;
    const usedSpace = LAYOUT.cardPadding * metrics.scale + titleSpace;

    // Calculate remaining space for location
    const remainingHeight = item.height - usedSpace;
    const maxLocationLines = Math.max(2, Math.floor(remainingHeight / (LAYOUT.lineHeights.location * metrics.scale)));

    return maxLocationLines;
  }, [contentLevel, item.height, item.location, titleLines, metrics.scale]);

  // Dynamic styles specific to this card instance
  const dynamicStyles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          position: 'absolute',
          top: item.topOffset,
          left: `${leftPosition}%`,
          width: `${columnWidth}%`,
          height: item.height,
          paddingHorizontal: 2,
          paddingVertical: 1,
        },
        card: {
          flex: 1,
          backgroundColor: item.compactedTheme ? undefined : backgroundColor,
          borderRadius: 4,
          borderWidth: 1,
          borderColor: theme.colors.background,
          overflow: 'hidden',
          // Something not on the server yet must not pass for a real event.
          ...(item.pending && {borderStyle: 'dashed', borderColor: theme.colors.twitarrYellow, opacity: 0.75}),
        },
        text: {
          color: textColor,
          fontWeight: 'bold',
        },
        location: {
          color: textColor,
        },
      }),
    [
      item.topOffset,
      item.height,
      item.compactedTheme,
      item.pending,
      leftPosition,
      columnWidth,
      backgroundColor,
      textColor,
      theme.colors.background,
      theme.colors.twitarrYellow,
    ],
  );

  const showLocation = contentLevel === 'titleAndLocation' && item.location;

  /**
   * Making the conscious decision to not show a muted badge here. Being muted is not
   * really a day planning concern.
   */
  return (
    <View style={dynamicStyles.container}>
      <TouchableRipple style={dynamicStyles.card} onPress={onPress} onLongPress={onLongPress} borderless>
        <View style={staticStyles.fill}>
          {item.compactedTheme && (
            <LinearGradient
              colors={[backgroundColor, backgroundColor, rgbToTransparent(backgroundColor)]}
              locations={[0, COMPACT_THEME_FADE_START, 1]}
              start={{x: 0, y: 0}}
              end={{x: 0, y: 1}}
              pointerEvents={'none'}
              style={StyleSheet.absoluteFill}
            />
          )}
          <View style={staticStyles.content}>
            {item.cancelled && <ScheduleItemStatusBadge status={'Cancelled'} align={'left'} />}
            {item.pending && <ScheduleItemStatusBadge status={'Not Sent'} align={'left'} warning={true} />}
            <Text style={dynamicStyles.text} numberOfLines={titleLines} ellipsizeMode={'tail'}>
              {showNeedsPhotographerIcon && (
                <AppIcon icon={AppIcons.needsPhotographer} color={theme.colors.onTwitarrNegativeButton} small />
              )}
              {showNeedsPhotographerIcon && ' '}
              {showPhotographerIcon && (
                <AppIcon icon={AppIcons.shutternaut} color={theme.colors.onTwitarrNegativeButton} small />
              )}
              {showPhotographerIcon && ' '}
              {item.title}
            </Text>
            {showLocation && (
              <Text
                style={dynamicStyles.location}
                variant={'bodySmall'}
                numberOfLines={locationLines}
                ellipsizeMode={'tail'}>
                {item.location}
              </Text>
            )}
          </View>
          {(highlighted || isOpen) && (
            <ScheduleItemHighlightView borderRadius={3} variant={isOpen ? 'open' : 'marked'} />
          )}
        </View>
      </TouchableRipple>
    </View>
  );
};
