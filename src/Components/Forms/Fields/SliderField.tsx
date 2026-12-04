import {useFormikContext} from 'formik';
import React from 'react';

import {SliderRow, type SliderRowProps} from '#src/Components/Forms/Fields/SliderRow';

interface SliderFieldProps extends SliderRowProps {
  name: string;
}

/**
 * A SliderRow bound to a Formik field. Outside a form, use SliderRow directly.
 */
export const SliderField = ({name, onValueChange, ...rest}: SliderFieldProps) => {
  const {setFieldValue} = useFormikContext();

  const handleValueChange = (value: number) => {
    void setFieldValue(name, value);
    onValueChange?.(value);
  };

  return <SliderRow {...rest} onValueChange={handleValueChange} />;
};
