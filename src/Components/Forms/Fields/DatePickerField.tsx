import {format} from 'date-fns';
import {useField, useFormikContext} from 'formik';
import React from 'react';
import {View} from 'react-native';
import {DatePickerModal} from 'react-native-paper-dates';
import type {CalendarDate, ValidRangeType} from 'react-native-paper-dates/src/Date/Calendar';

import {ValueRow} from '#src/Components/Forms/Fields/ValueRow';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {wallClockOfInstant, wallClockToPickerDate} from '#src/Libraries/Time/ShipTime';

interface DatePickerFieldProps {
  name: string;
  testID: string;
  /**
   * When true, selectable dates are limited to the cruise week: the port calendar's first and last day of the sailing.
   * Off by default; pass true for event forms that should stay on-ship.
   */
  limitRange?: boolean;
  startYear?: number;
  endYear?: number;
  validRange?: ValidRangeType;
  label?: string;
  disabled?: boolean;
}

/**
 * Formik date field backed by react-native-paper-dates, as a row of a `RowGroup`.
 * Does not restrict selection to the cruise week unless `limitRange` is set.
 */
export const DatePickerField = ({
  name,
  testID,
  limitRange = false,
  startYear,
  endYear,
  validRange,
  label = 'Date',
  disabled = false,
}: DatePickerFieldProps) => {
  const {startDate, endDate} = useCruise();
  const {portTimeZoneID} = useServerProfile();
  const [field, meta] = useField<Date>(name);
  const {setFieldValue, isSubmitting} = useFormikContext();
  const [visible, setVisible] = React.useState(false);

  // The sailing's first and last calendar days in the port zone, as picker dates. The device zone only carries them.
  const cruiseRange = React.useMemo(() => {
    const first = wallClockToPickerDate(wallClockOfInstant(startDate, portTimeZoneID));
    const last = wallClockToPickerDate(wallClockOfInstant(endDate, portTimeZoneID));
    return {startDate: first, endDate: last};
  }, [startDate, endDate, portTimeZoneID]);

  const onDismiss = React.useCallback(() => {
    setVisible(false);
  }, [setVisible]);

  const onConfirm = (params: {date: CalendarDate}) => {
    setVisible(false);
    if (params.date) {
      void setFieldValue(name, params.date);
    }
  };

  // The value is a picker date: a device-local carrier for a ship calendar date (see `wallClockToPickerDate`), so it is
  // formatted in the device zone it was built in. That reads the same calendar date in every zone. A date that can be
  // outside the cruise week shows its year.
  const getDateFormat = () => {
    return format(field.value, limitRange ? 'EEE, MMM d' : 'EEE, MMM d, yyyy');
  };

  return (
    <View>
      <ValueRow
        testID={testID}
        label={label}
        value={getDateFormat()}
        errorText={meta.error}
        disabled={disabled || isSubmitting}
        onPress={() => setVisible(true)}
      />
      <DatePickerModal
        visible={visible}
        onDismiss={onDismiss}
        onConfirm={onConfirm}
        date={field.value}
        locale={'en'}
        mode={'single'}
        startYear={limitRange ? cruiseRange.startDate.getFullYear() : startYear}
        endYear={limitRange ? cruiseRange.endDate.getFullYear() : endYear}
        validRange={limitRange ? cruiseRange : validRange}
      />
    </View>
  );
};
