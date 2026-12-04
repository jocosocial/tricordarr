import React, {type ReactNode} from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {Card, Text, TouchableRipple} from 'react-native-paper';

import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {EventCardNowView} from '#src/Components/Views/Schedule/EventCardNowView';
import {EventCardSoonView} from '#src/Components/Views/Schedule/EventCardSoonView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getDurationString} from '#src/Libraries/DateTime';
import {isAndroid} from '#src/Libraries/Platform/Detection';
import type {UserHeader} from '#src/Structs/ControllerStructs';
import type {ScheduleCardMarkerType} from '#src/Types';

interface ScheduleItemCardBaseProps {
  title: string;
  author?: UserHeader;
  participation?: string;
  location?: string;
  onPress?: () => void;
  cardStyle?: StyleProp<ViewStyle>;
  /** When set (e.g. gold team cards), overrides default text color for title and body. */
  contentColor?: string;
  titleRight?: () => ReactNode;
  startTime?: string;
  endTime?: string;
  timeZoneID?: string;
  showDay?: boolean;
  description?: string;
  onLongPress?: () => void;
  marker?: ScheduleCardMarkerType;
  titleHeader?: string;
  /** When true and marker is 'soon', the soon marker gets a 1px black right border (e.g. gold card contrast). */
  showMarkerBorder?: boolean;
  disabled?: boolean;
}

export const ScheduleItemCardBase = ({
  title,
  author,
  participation,
  cardStyle,
  contentColor,
  location,
  onPress,
  titleRight,
  startTime,
  endTime,
  timeZoneID,
  onLongPress,
  marker,
  description,
  titleHeader,
  showDay = false,
  showMarkerBorder = false,
  disabled = false,
}: ScheduleItemCardBaseProps) => {
  const {commonStyles} = useStyles();
  const {appConfig} = useConfig();

  const styles = StyleSheet.create({
    cardContent: {
      ...commonStyles.paddingVerticalZero,
      ...commonStyles.paddingLeftZero,
      ...commonStyles.justifyCenter,
      ...commonStyles.paddingBottomZero,
    },
    contentView: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
    },
    contentBody: {
      ...commonStyles.flex,
      ...commonStyles.marginLeft,
      ...commonStyles.paddingVertical,
    },
    bodyText: {
      ...commonStyles.onTwitarrButton,
      ...(contentColor !== undefined && {color: contentColor}),
    },
    titleText: {
      ...commonStyles.bold,
      ...commonStyles.onTwitarrButton,
      ...(contentColor !== undefined && {color: contentColor}),
      // I am convinced there is a regression in Android 15 or RN 0.76 on A15
      // because everything worked without it. Now for certain string lengths
      // an extra blank line gets drawn in the Text element. Happens with Paper
      // and Native components. The combination of lineHeight + fontWeight +
      // fontSize seem to be the trigger.
      // import {Text as NativeText} from 'react-native';
      // const nativeTextStyle: TextStyle = {
      //   fontWeight: 'bold',
      //   fontSize: 16,
      //   lineHeight: 24,
      //   backgroundColor: 'pink',
      // };
      // <NativeText style={nativeTextStyle}>Theme: Robot Day</NativeText>
      // GPT-5.4 added  the includeFOntPadding bit as well as minWidth below.
      ...(isAndroid && {includeFontPadding: false}),
      lineHeight: undefined,
    },
    titleContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.justifySpaceBetween,
    },
    titleTextContainer: {
      ...commonStyles.flexStart,
      ...commonStyles.flex,
      minWidth: 0,
    },
    badgeContainer: {
      ...commonStyles.flexStart,
      ...commonStyles.marginLeftSmall,
    },
  });

  const duration = getDurationString(startTime, endTime, timeZoneID, showDay, appConfig.schedule.timeZoneLabelMode);

  return (
    <Card mode={'contained'} style={cardStyle}>
      <TouchableRipple onPress={onPress} onLongPress={onLongPress} disabled={disabled}>
        <Card.Content style={styles.cardContent}>
          <View style={styles.contentView}>
            {marker === 'now' && <EventCardNowView />}
            {marker === 'soon' && <EventCardSoonView showMarkerBorder={showMarkerBorder} />}
            <View style={styles.contentBody}>
              <View style={styles.titleContainer}>
                <View style={styles.titleTextContainer}>
                  {titleHeader && (
                    <Text style={styles.titleText} variant={'titleMedium'}>
                      {titleHeader}
                    </Text>
                  )}
                  <Text style={styles.titleText} variant={'titleMedium'}>
                    {title}
                  </Text>
                </View>
                <View style={styles.badgeContainer}>{titleRight && titleRight()}</View>
              </View>
              {duration && (
                <Text style={styles.bodyText} variant={'bodyMedium'}>
                  {duration}
                </Text>
              )}
              {location && (
                <Text style={styles.bodyText} variant={'bodyMedium'}>
                  {location}
                </Text>
              )}
              {author && (
                <UserBylineTag
                  style={styles.bodyText}
                  variant={'bodyMedium'}
                  user={author}
                  prefix={'Hosted by:'}
                  includePronoun={false}
                  // Selectable here gets in the way of onLongPress in card items.
                  selectable={false}
                />
              )}
              {participation && (
                <Text style={styles.bodyText} variant={'bodyMedium'}>
                  {participation}
                </Text>
              )}
              {description && (
                <Text style={styles.bodyText} variant={'bodyMedium'}>
                  {description}
                </Text>
              )}
            </View>
          </View>
        </Card.Content>
      </TouchableRipple>
    </Card>
  );
};
