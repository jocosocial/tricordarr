import React, {type ReactNode, useMemo} from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {Card, Text, TouchableRipple} from 'react-native-paper';

import {EventCardNowView} from '#src/Components/Views/Schedule/EventCardNowView';
import {EventCardSoonView} from '#src/Components/Views/Schedule/EventCardSoonView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getEndTimeLabel} from '#src/Libraries/DateTime';
import {isAndroid} from '#src/Libraries/Platform/Detection';
import type {ScheduleCardMarkerType} from '#src/Types';

/** The smallest height of a card. Room for a two line title and the line under it, so a row of cards is even. */
const CARD_MIN_HEIGHT = 88;
/** The same, for a card with a host line as well. */
const CARD_WITH_FOOTER_MIN_HEIGHT = 112;

interface ScheduleItemCompactCardBaseProps {
  title: string;
  location?: string;
  startTime?: string;
  endTime?: string;
  timeZoneID?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  cardStyle?: StyleProp<ViewStyle>;
  /** Overrides the text colour of the whole card, such as a gold card's dark text. */
  contentColor?: string;
  /** The corner of the card: a favorite star, badges. Sized by the caller; a 44 point target belongs here. */
  titleRight?: () => ReactNode;
  marker?: ScheduleCardMarkerType;
  /** A gold card's marker gets a border for contrast. */
  showMarkerBorder?: boolean;
  /** The line under the times, at the left, such as who is hosting. Giving this or `footerRight` adds the line. */
  footerLeft?: string;
  /** The same line, at the right, such as how many have joined. */
  footerRight?: string;
  disabled?: boolean;
}

/**
 * The compact schedule card the grid is made of: a title of at most two lines, when it ends and where, and an optional
 * line of host and joined count. It takes the same colours and markers as the card the list shows, so the two
 * layouts differ in size only. Several sit in a row, so a card must never be wider than its column.
 */
export const ScheduleItemCompactCardBase = ({
  title,
  location,
  startTime,
  endTime,
  timeZoneID,
  onPress,
  onLongPress,
  cardStyle,
  contentColor,
  titleRight,
  marker,
  showMarkerBorder = false,
  footerLeft,
  footerRight,
  disabled = false,
}: ScheduleItemCompactCardBaseProps) => {
  const {commonStyles} = useStyles();
  const hasFooter = footerLeft !== undefined || footerRight !== undefined;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          ...commonStyles.flexRow,
          minHeight: hasFooter ? CARD_WITH_FOOTER_MIN_HEIGHT : CARD_MIN_HEIGHT,
        },
        body: {
          ...commonStyles.flex,
          ...commonStyles.marginLeftSmall,
          ...commonStyles.paddingVerticalSmall,
          ...commonStyles.paddingRightSmall,
          minWidth: 0,
          justifyContent: 'space-between',
        },
        titleRow: {
          ...commonStyles.flexRow,
          alignItems: 'flex-start',
        },
        titleText: {
          ...commonStyles.flex,
          ...commonStyles.bold,
          ...commonStyles.onTwitarrButton,
          ...(contentColor !== undefined && {color: contentColor}),
          ...(isAndroid && {includeFontPadding: false}),
          lineHeight: undefined,
        },
        bodyText: {
          ...commonStyles.onTwitarrButton,
          ...(contentColor !== undefined && {color: contentColor}),
        },
        footerRow: {
          ...commonStyles.flexRow,
          ...commonStyles.justifySpaceBetween,
        },
        footerLeft: {
          ...commonStyles.flex,
          ...commonStyles.onTwitarrButton,
          ...(contentColor !== undefined && {color: contentColor}),
        },
        footerRight: {
          ...commonStyles.bold,
          ...commonStyles.onTwitarrButton,
          ...(contentColor !== undefined && {color: contentColor}),
          ...commonStyles.marginLeftSmall,
        },
      }),
    [commonStyles, contentColor, hasFooter],
  );

  const endLabel = getEndTimeLabel(startTime, endTime, timeZoneID);
  const whenAndWhere = [endLabel ? `to ${endLabel}` : undefined, location].filter(Boolean).join(' · ');

  return (
    <Card mode={'contained'} style={cardStyle}>
      <TouchableRipple onPress={onPress} onLongPress={onLongPress} disabled={disabled}>
        <View style={styles.content}>
          {marker === 'now' && <EventCardNowView />}
          {marker === 'soon' && <EventCardSoonView showMarkerBorder={showMarkerBorder} />}
          <View style={styles.body}>
            <View style={styles.titleRow}>
              <Text style={styles.titleText} variant={'titleMedium'} numberOfLines={2}>
                {title}
              </Text>
              {titleRight && titleRight()}
            </View>
            {whenAndWhere ? (
              <Text style={styles.bodyText} variant={'bodyMedium'} numberOfLines={1}>
                {whenAndWhere}
              </Text>
            ) : null}
            {hasFooter && (
              <View style={styles.footerRow}>
                <Text style={styles.footerLeft} variant={'bodyMedium'} numberOfLines={1}>
                  {footerLeft}
                </Text>
                <Text style={styles.footerRight} variant={'bodyMedium'} numberOfLines={1}>
                  {footerRight}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableRipple>
    </Card>
  );
};
