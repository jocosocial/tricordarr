import {useFormikContext} from 'formik';
import React from 'react';

import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {getShipTimeLabel} from '#src/Libraries/Time/ScheduleFormTime';

interface ShipTimePickerFieldProps {
  /** Name of the time of day field ({hours, minutes}). */
  name: string;
  /** Name of the date field the time belongs with. */
  dateName: string;
  testID: string;
  /**
   * For an edit, the zone the item reports. While the date and time are as the form opened with, the label follows the
   * pass of a repeated hour the item is on.
   */
  originalTimeZoneID?: string;
}

/**
 * A time of day field for a ship wall clock. Under the button it says which zone the time is in, as the ship's UTC
 * offset at the date and time the form holds, so it changes as the date moves across a zone change.
 */
export const ShipTimePickerField = ({name, dateName, testID, originalTimeZoneID}: ShipTimePickerFieldProps) => {
  const {values, initialValues} = useFormikContext<Record<string, unknown>>();
  const {zones} = useTimeZone();
  const date = values[dateName] as Date | undefined;
  const time = values[name] as {hours: number; minutes: number} | undefined;
  const originalDate = initialValues[dateName] as Date | undefined;
  const originalTime = initialValues[name] as {hours: number; minutes: number} | undefined;
  const original =
    originalTimeZoneID && originalDate && originalTime
      ? {startDate: originalDate, startTime: originalTime, timeZoneID: originalTimeZoneID}
      : undefined;
  const label =
    date && time ? getShipTimeLabel({startDate: date, startTime: time}, zones, getCorrectedNow(), original) : undefined;

  return <TimePickerField name={name} testID={testID} helperText={label} />;
};
