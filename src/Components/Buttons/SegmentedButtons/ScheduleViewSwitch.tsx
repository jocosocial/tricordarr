import React, {useMemo} from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import {AppIcons} from '#src/Enums/Icons';
import type {ScheduleViewMode} from '#src/Libraries/ScheduleViewLayout';

/** Room for a label such as "Your day" beside its icon. */
const SEGMENT_WIDTH = 125;

interface ScheduleViewSwitchProps {
  value: ScheduleViewMode;
  onChange: (mode: ScheduleViewMode) => void;
  /** Your day is the Day Planner and needs an account. */
  showYourDay: boolean;
  showRooms: boolean;
}

/**
 * The List / Your day / Rooms choice above the schedule.
 */
export const ScheduleViewSwitch = ({value, onChange, showYourDay, showRooms}: ScheduleViewSwitchProps) => {
  const buttons = useMemo(
    () => [
      {value: 'list', label: 'List', icon: AppIcons.scheduleViewList, testID: 'scheduleViewList-button'},
      ...(showYourDay
        ? [
            {
              value: 'yourDay',
              label: 'Your day',
              icon: AppIcons.scheduleViewYourDay,
              testID: 'scheduleViewYourDay-button',
            },
          ]
        : []),
      ...(showRooms
        ? [{value: 'rooms', label: 'Rooms', icon: AppIcons.scheduleViewRooms, testID: 'scheduleViewRooms-button'}]
        : []),
    ],
    [showYourDay, showRooms],
  );
  const style = useMemo(() => ({width: buttons.length * SEGMENT_WIDTH}), [buttons.length]);
  return (
    <AppSegmentedButtons
      style={style}
      buttons={buttons}
      value={value}
      onValueChange={next => onChange(next as ScheduleViewMode)}
    />
  );
};
