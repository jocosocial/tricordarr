import {useFormikContext} from 'formik';
import React from 'react';

import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {getShipTimeLabel, getShipTimeNotice} from '#src/Libraries/Time/ScheduleFormTime';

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
 * offset at the date and time the form holds, so it changes as the date moves across a zone change. A time the ship's
 * clocks skip or repeat gets a notice saying what will be saved.
 */
export const ShipTimePickerField = ({name, dateName, testID, originalTimeZoneID}: ShipTimePickerFieldProps) => {
  const {values, initialValues} = useFormikContext<Record<string, unknown>>();
  const {zones} = useTimeZone();
  // The repeated hour's pass depends on now, so the label follows the clock.
  const now = useDateTime('minute');
  const date = values[dateName] as Date | undefined;
  const time = values[name] as {hours: number; minutes: number} | undefined;
  const originalDate = initialValues[dateName] as Date | undefined;
  const originalTime = initialValues[name] as {hours: number; minutes: number} | undefined;
  const original =
    originalTimeZoneID && originalDate && originalTime
      ? {startDate: originalDate, startTime: originalTime, timeZoneID: originalTimeZoneID}
      : undefined;
  const start = date && time ? {startDate: date, startTime: time} : undefined;
  const label = start && getShipTimeLabel(start, zones, now, original);
  const notice = start && getShipTimeNotice(start, zones, now, original);

  return <TimePickerField name={name} testID={testID} helperText={label} noticeText={notice} />;
};
