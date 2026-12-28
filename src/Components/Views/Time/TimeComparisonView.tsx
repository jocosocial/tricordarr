import {useIsFocused} from '@react-navigation/native';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {TimeNoticeView} from '#src/Components/Views/Time/TimeNoticeView';
import {WallClockCard} from '#src/Components/Views/Time/WallClockCard';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useClockSkewMs} from '#src/Hooks/Time/useClockSkewMs';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getClockCorrectionMs} from '#src/Libraries/Time/ClockSkew';
import {getDeviceUtcOffsetSeconds} from '#src/Libraries/Time/DeviceTime';
import {compareTimes, type TimeComparisonStatus} from '#src/Libraries/Time/TimeComparison';

/** Above this text scale the clocks stack, because their words no longer fit in half a phone. */
const SIDE_BY_SIDE_MAX_TEXT_SCALE = 1.3;

const STATUS_ICONS: Record<TimeComparisonStatus, string> = {
  match: AppIcons.passed,
  mismatch: AppIcons.error,
  unchecked: AppIcons.info,
};

/**
 * Two wall clocks, the ship's and the device's, under a reminder that the ship's own clocks win, with whether the two
 * agree and what to do if they don't. It ticks every second, so keep anything that doesn't out of it.
 */
export const TimeComparisonView = () => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {scale: chosenScale, followsDevice, deviceScale} = useTextScale();
  const isSideBySide = (followsDevice ? deviceScale : chosenScale) <= SIDE_BY_SIDE_MAX_TEXT_SCALE;
  const {tzAtTime, zones} = useTimeZone();
  const clockSkewMs = useClockSkewMs();
  // The screen stays mounted in its own tab, so it only ticks every second while someone can see it.
  const isFocused = useIsFocused();
  const now = useDateTime(isFocused ? 'second' : 'minute');
  // The device's own clock: the corrected now with the correction taken off.
  const deviceNow = new Date(now.getTime() - getClockCorrectionMs(clockSkewMs));
  const {boat, device, status, title, message} = compareTimes({
    deviceNow,
    deviceOffsetSeconds: getDeviceUtcOffsetSeconds(deviceNow),
    clockSkewMs,
    getBoatTimeZoneID: tzAtTime,
    hasZoneTable: zones.records !== undefined,
  });

  const statusColors = {
    match: {background: theme.colors.primaryContainer, text: theme.colors.onPrimaryContainer},
    mismatch: {background: theme.colors.errorContainer, text: theme.colors.onErrorContainer},
    unchecked: {background: theme.colors.surfaceVariant, text: theme.colors.onSurfaceVariant},
  }[status];

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.marginHorizontalSmall,
          marginVertical: styleDefaults.marginSize / 2,
          gap: styleDefaults.marginSize / 2,
        },
        clocks: {
          flexDirection: isSideBySide ? 'row' : 'column',
          gap: styleDefaults.marginSize / 2,
        },
      }),
    [commonStyles, isSideBySide, styleDefaults.marginSize],
  );

  return (
    <View style={styles.container}>
      <TimeNoticeView
        icon={AppIcons.error}
        message={'If Boat Time doesn’t match the clocks on the ship, the ship is right and Twitarr is wrong.'}
        backgroundColor={theme.colors.twitarrYellow}
        textColor={theme.colors.onTwitarrYellow}
        testID={'shipIsRight-notice'}
      />
      <View style={styles.clocks}>
        <WallClockCard
          title={'Boat Time'}
          caption={'Clocks on the ship'}
          reading={boat}
          rimColor={theme.colors.primary}
          sharesRow={isSideBySide}
          testID={'boatTime-clock'}
        />
        <WallClockCard
          title={'Device Time'}
          caption={'The device you’re holding'}
          reading={device}
          rimColor={theme.colors.outline}
          sharesRow={isSideBySide}
          testID={'deviceTime-clock'}
        />
      </View>
      <TimeNoticeView
        icon={STATUS_ICONS[status]}
        title={title}
        message={message}
        backgroundColor={statusColors.background}
        textColor={statusColors.text}
        testID={`timeComparison-${status}`}
      />
    </View>
  );
};
