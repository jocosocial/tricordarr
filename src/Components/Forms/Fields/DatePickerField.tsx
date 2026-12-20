import {format} from 'date-fns';
import {useField, useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {DatePickerModal} from 'react-native-paper-dates';
import type {CalendarDate, ValidRangeType} from 'react-native-paper-dates/src/Date/Calendar';

import {HelperText} from '#src/Components/Text/HelperText';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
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
 * Formik date field backed by react-native-paper-dates.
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
  const {setFieldValue} = useFormikContext();
  const [visible, setVisible] = React.useState(false);
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();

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

  const styles = StyleSheet.create({
    button: {
      ...commonStyles.roundedBorder,
      ...commonStyles.flex,
      minHeight: 48,
      borderColor: meta.error ? theme.colors.error : theme.colors.onBackground,
    },
    text: {
      // paddingLeft: 8,
      fontSize: styleDefaults.fontSize,
      fontWeight: 'normal',
      ...commonStyles.fontFamilyNormal,
      // minHeight on the button owns the height; Paper's default vertical label margin would only pad it.
      marginVertical: 0,
      marginHorizontal: 14,
    },
    errorText: {
      paddingHorizontal: 0,
    },
    content: {
      ...commonStyles.flexRow,
      ...commonStyles.flex,
      minHeight: 48,
      justifyContent: 'flex-start',
    },
  });

  // The value is a picker date: a device-local carrier for a ship calendar date (see `wallClockToPickerDate`), so it is
  // formatted in the device zone it was built in. That reads the same calendar date in every zone.
  const getDateFormat = () => {
    return format(field.value, 'MM/dd/yyyy');
  };

  return (
    <View>
      <Button
        testID={testID}
        disabled={disabled}
        buttonColor={theme.colors.background}
        textColor={theme.colors.onBackground}
        labelStyle={styles.text}
        contentStyle={styles.content}
        style={styles.button}
        onPress={() => setVisible(true)}
        mode={'outlined'}>
        {label} ({getDateFormat()})
      </Button>
      {meta.error && (
        <HelperText style={styles.errorText} type={'error'}>
          {meta.error}
        </HelperText>
      )}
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
