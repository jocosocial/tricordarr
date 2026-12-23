import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {ScheduleItemStatusBadge} from '#src/Components/Badges/ScheduleItemStatusBadge';
import {ScheduleItemCardBase} from '#src/Components/Cards/Schedule/ScheduleItemCardBase';
import {ScheduleItemCompactCardBase} from '#src/Components/Cards/Schedule/ScheduleItemCompactCardBase';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {PendingScheduleItem} from '#src/Libraries/Outbox/OutboxSchedule';
import type {ScheduleCardMarkerType} from '#src/Types';

interface PendingScheduleItemCardProps {
  item: PendingScheduleItem;
  onPress?: () => void;
  marker?: ScheduleCardMarkerType;
  /** The small card the tablet grid is made of. */
  compact?: boolean;
}

/**
 * The badge in the card's corner. Defined once so the card does not hand its base a new function each render.
 */
const renderNotSentBadge = () => <ScheduleItemStatusBadge status={'Not Sent'} warning={true} />;

/**
 * A schedule card for something the server does not have yet. It is drawn unlike a real event (dashed
 * outline, "Not Sent" badge, its standing spelled out) so it cannot be taken for one.
 */
export const PendingScheduleItemCard = ({item, onPress, marker, compact = false}: PendingScheduleItemCardProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surfaceVariant,
          borderColor: theme.colors.twitarrYellow,
          borderStyle: 'dashed',
          borderWidth: styleDefaults.marginSize / 5,
          ...commonStyles.roundedBorderCard,
        },
      }),
    [commonStyles, styleDefaults, theme.colors.surfaceVariant, theme.colors.twitarrYellow],
  );

  if (compact) {
    return (
      <ScheduleItemCompactCardBase
        cardStyle={styles.card}
        contentColor={theme.colors.onSurfaceVariant}
        title={item.title}
        location={item.location}
        startTime={item.startTime}
        endTime={item.endTime}
        timeZoneID={item.timeZoneID}
        footerLeft={item.statusText}
        titleRight={renderNotSentBadge}
        onPress={onPress}
        marker={marker}
      />
    );
  }

  return (
    <ScheduleItemCardBase
      cardStyle={styles.card}
      contentColor={theme.colors.onSurfaceVariant}
      title={item.title}
      location={item.location}
      startTime={item.startTime}
      endTime={item.endTime}
      timeZoneID={item.timeZoneID}
      description={item.statusText}
      titleRight={renderNotSentBadge}
      onPress={onPress}
      marker={marker}
    />
  );
};
