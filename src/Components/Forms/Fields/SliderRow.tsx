import Slider from '@react-native-community/slider';
import pluralize from 'pluralize';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {SettingAnchor} from '#src/Components/Lists/SettingAnchor';
import {HelperText} from '#src/Components/Text/HelperText';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

export interface SliderRowProps {
  testID: string;
  label: string;
  value: number;
  minimumValue: number;
  maximumValue: number;
  disabled?: boolean;
  step?: number;
  helperText?: string;
  unit?: string;
  /** Formats the value shown in the label. Replaces the value and `unit` text. */
  formatValue?: (value: number) => string;
  onValueChange?: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
}

/**
 * A labelled slider with optional helper text. Presentational only (no Formik); SliderField binds it to a
 * Formik field. Inside a `RowGroup` it is a padded row of its own.
 */
export const SliderRow = (props: SliderRowProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const inGroup = useInsideRowGroup();
  const groupRowStyle = useGroupRowStyle();
  // Paper's HelperText pads 12 horizontally; zero it so the text lines up flush with the label.
  const styles = useMemo(
    () =>
      StyleSheet.create({
        helperText: {...commonStyles.onBackground, paddingHorizontal: 0},
        groupRow: groupRowStyle,
      }),
    [commonStyles, groupRowStyle],
  );

  return (
    <SettingAnchor id={props.testID}>
      <View style={inGroup ? styles.groupRow : undefined}>
        <Text style={commonStyles.marginBottomSmall}>
          {props.label}:{' '}
          {props.formatValue
            ? props.formatValue(props.value)
            : `${props.value} ${props.unit ? pluralize(props.unit, props.value) : ''}`}
        </Text>
        <Slider
          testID={props.testID}
          minimumValue={props.minimumValue}
          maximumValue={props.maximumValue}
          value={props.value}
          disabled={props.disabled}
          onValueChange={props.onValueChange}
          step={props.step}
          thumbTintColor={theme.colors.onBackground}
          onSlidingComplete={props.onSlidingComplete}
        />
        {props.helperText && (
          <HelperText style={styles.helperText} type={'info'}>
            {props.helperText}
          </HelperText>
        )}
      </View>
    </SettingAnchor>
  );
};
