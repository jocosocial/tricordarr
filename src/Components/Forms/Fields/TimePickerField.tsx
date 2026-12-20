import {useField, useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {TimePickerModal} from 'react-native-paper-dates';

import {HelperText} from '#src/Components/Text/HelperText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {formatTimeOfDay} from '#src/Libraries/Time/ShipTime';

interface TimePickerFieldProps {
  name: string;
  testID: string;
  /** Shown under the button, such as the zone the time is in. */
  helperText?: string;
  /** Shown under the helper text when the time needs explaining, such as one the ship's clocks skip. */
  noticeText?: string;
}

interface TimePick {
  hours: number;
  minutes: number;
}

/**
 * Formik time of day field ({hours, minutes}) backed by react-native-paper-dates.
 */
export const TimePickerField = ({name, testID, helperText, noticeText}: TimePickerFieldProps) => {
  const [field, meta] = useField<TimePick>(name);
  const {setFieldValue} = useFormikContext();
  const [visible, setVisible] = React.useState(false);
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();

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

  const styles = StyleSheet.create({
    button: {
      ...commonStyles.roundedBorder,
      ...commonStyles.flex,
      minHeight: 48,
      borderColor: meta.error ? theme.colors.error : theme.colors.onBackground,
    },
    text: {
      fontSize: styleDefaults.fontSize,
      fontWeight: 'normal',
      ...commonStyles.fontFamilyNormal,
      // minHeight on the button owns the height; Paper's default vertical label margin would only pad it.
      marginVertical: 0,
      marginHorizontal: 14,
    },
    content: {
      ...commonStyles.flexRow,
      ...commonStyles.flex,
      minHeight: 48,
      justifyContent: 'flex-start',
    },
  });

  return (
    <View>
      <Button
        testID={testID}
        buttonColor={theme.colors.background}
        textColor={theme.colors.onBackground}
        labelStyle={styles.text}
        contentStyle={styles.content}
        style={styles.button}
        onPress={() => setVisible(true)}
        mode={'outlined'}>
        Time ({formatTimeOfDay(field.value)})
      </Button>
      {helperText && <HelperText type={'info'}>{helperText}</HelperText>}
      {noticeText && (
        <HelperText type={'info'} testID={`${testID}-notice`}>
          {noticeText}
        </HelperText>
      )}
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
