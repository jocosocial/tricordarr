import {format} from 'date-fns';
import {useField, useFormikContext} from 'formik';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';
import {TimePickerModal} from 'react-native-paper-dates';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface TimePickerFieldProps {
  name: string;
  testID: string;
}

interface TimePick {
  hours: number;
  minutes: number;
}

export const TimePickerField = ({name, testID}: TimePickerFieldProps) => {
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

  const getTimeLabel = () => {
    let eventStartDate = new Date(0);
    eventStartDate.setHours(field.value.hours);
    eventStartDate.setMinutes(field.value.minutes);
    return format(eventStartDate, 'hh:mm a');
  };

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
        Time ({getTimeLabel()})
      </Button>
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
