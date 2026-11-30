import {useField} from 'formik';
import React from 'react';

import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';

interface BooleanFieldProps {
  onPress?: () => void;
  value?: boolean;
  name: string;
  testID: string;
  label: string;
  helperText?: string;
  icon?: string;
  disabled?: boolean;
}

/**
 * A SwitchRow bound to a Formik boolean field. Outside a form, use SwitchRow directly.
 */
export const BooleanField = ({name, onPress, value, ...rest}: BooleanFieldProps) => {
  const [field, , helpers] = useField<boolean>(name);

  const onPressDefault = () => {
    void helpers.setValue(!field.value);
  };

  return (
    <SwitchRow {...rest} value={value === undefined ? field.value : value} onValueChange={onPress || onPressDefault} />
  );
};
