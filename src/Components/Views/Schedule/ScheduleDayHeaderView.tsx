import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text} from 'react-native-paper';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {formatCruiseDay} from '#src/Libraries/Time/CruiseCalendar';

interface ScheduleDayHeaderViewProps {
  navigatePreviousDay?: () => void;
  navigateNextDay?: () => void;
  selectedCruiseDay: number;
  disableDayButtons?: boolean;
  hideDayButtons?: boolean;
}

export const ScheduleDayHeaderView = ({
  navigatePreviousDay,
  navigateNextDay,
  selectedCruiseDay,
  disableDayButtons,
  hideDayButtons = false,
}: ScheduleDayHeaderViewProps) => {
  const {commonStyles} = useStyles();
  const {cruiseDays, adjustedCruiseDayToday, cruiseLength, portTimeZoneID} = useCruise();

  const styles = StyleSheet.create({
    headerText: {
      ...commonStyles.paddingHorizontalSmall,
      ...commonStyles.bold,
      ...commonStyles.textCenter,
    },
    headerTextContainer: {
      ...commonStyles.flexGrow,
      ...commonStyles.flexShrink,
      minWidth: 0,
      ...commonStyles.justifyCenter,
      ...commonStyles.alignItemsCenter,
    },
    headerView: {
      ...commonStyles.flexRow,
      minHeight: 40,
    },
  });

  return (
    <View style={styles.headerView}>
      {!hideDayButtons && (
        <IconButton
          icon={AppIcons.back}
          onPress={navigatePreviousDay}
          disabled={disableDayButtons || selectedCruiseDay === 1}
        />
      )}
      <View style={styles.headerTextContainer}>
        <Text style={styles.headerText}>
          {formatCruiseDay(cruiseDays[selectedCruiseDay - 1], portTimeZoneID, 'dddd MMMM Do')}
          {adjustedCruiseDayToday === selectedCruiseDay ? ' (Today)' : ''}
        </Text>
      </View>
      {!hideDayButtons && (
        <IconButton
          icon={AppIcons.forward}
          onPress={navigateNextDay}
          disabled={disableDayButtons || selectedCruiseDay === cruiseLength}
        />
      )}
    </View>
  );
};
