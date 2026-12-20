import React from 'react';
import type {SharedValue} from 'react-native-reanimated';

import {ScheduleHeaderButton} from '#src/Components/Buttons/ScheduleHeaderButton';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {formatCruiseDay} from '#src/Libraries/Time/CruiseCalendar';
import type {CruiseDayData} from '#src/Types';

interface ScheduleHeaderDayViewProps {
  cruiseDay: CruiseDayData;
  liveSelectedDay: SharedValue<number>;
  /** Stable across renders so this component's React.memo actually holds. */
  onSelect: (cruiseDay: number) => void;
  disabled?: boolean;
}

const ScheduleHeaderDayButtonComponent = (props: ScheduleHeaderDayViewProps) => {
  const {adjustedCruiseDayToday, portTimeZoneID} = useCruise();
  const isToday = props.cruiseDay.cruiseDay === adjustedCruiseDayToday;
  // The day's date is midnight in the port zone, so it is read there. Never in the device zone, which can be a day off.
  const primaryText = formatCruiseDay(props.cruiseDay, portTimeZoneID, 'ddd');
  const secondaryText = formatCruiseDay(props.cruiseDay, portTimeZoneID, 'MMM DD');

  return (
    <ScheduleHeaderButton
      liveSelectedDay={props.liveSelectedDay}
      cruiseDay={props.cruiseDay.cruiseDay}
      onSelect={props.onSelect}
      disabled={props.disabled}
      primaryText={primaryText}
      secondaryText={secondaryText}
      underlinePrimary={isToday}
      testID={`scheduleHeaderDay${props.cruiseDay.cruiseDay}-button`}
    />
  );
};

export const ScheduleHeaderDayButton = React.memo(ScheduleHeaderDayButtonComponent);
