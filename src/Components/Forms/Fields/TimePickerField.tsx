import {useField, useFormikContext} from 'formik';
import React from 'react';
import {View} from 'react-native';
import {TimePickerModal} from 'react-native-paper-dates';

import {ValueRow} from '#src/Components/Forms/Fields/ValueRow';
import {formatTimeOfDay} from '#src/Libraries/Time/ShipTime';

interface TimePickerFieldProps {
  name: string;
  testID: string;
  /** Shown under the label, such as the zone the time is in. */
  helperText?: string;
  /** Shown under the row when the time needs explaining, such as one the ship's clocks skip. */
  noticeText?: string;
}

interface TimePick {
  hours: number;
  minutes: number;
}

/**
 * Formik time of day field ({hours, minutes}) backed by react-native-paper-dates, as a row of a `RowGroup`.
 */
export const TimePickerField = ({name, testID, helperText, noticeText}: TimePickerFieldProps) => {
  const [field, meta] = useField<TimePick>(name);
  const {setFieldValue, isSubmitting} = useFormikContext();
  const [visible, setVisible] = React.useState(false);

  const onDismiss = React.useCallback(() => {
    setVisible(false);
  }, [setVisible]);

  const onConfirm = ({hours, minutes}: TimePick) => {
    setVisible(false);
    void setFieldValue(name, {
      hours: hours,
      minutes: minutes,
    });
  };

  return (
    <View>
      <ValueRow
        testID={testID}
        label={'Time'}
        value={formatTimeOfDay(field.value)}
        helperText={helperText}
        noticeText={noticeText}
        // A rule on the hours or minutes alone gives an object of messages, which has no one line to show.
        errorText={typeof meta.error === 'string' ? meta.error : undefined}
        disabled={isSubmitting}
        onPress={() => setVisible(true)}
      />
      <TimePickerModal
        visible={visible}
        onDismiss={onDismiss}
        onConfirm={onConfirm}
        hours={field.value.hours}
        minutes={field.value.minutes}
      />
    </View>
  );
};
