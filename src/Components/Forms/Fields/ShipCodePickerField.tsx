import React from 'react';

import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import type {ShipCode} from '#src/Enums/ShipCode';
import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';

interface ShipCodePickerFieldProps {
  name: string;
  testID: string;
  label: string;
  value: ShipCode;
  disabled?: boolean;
}

const getTitle = (choice: ShipCode | undefined) => ShipCodeHelpers.getLabel(choice);

export const ShipCodePickerField = ({name, testID, label, value, disabled}: ShipCodePickerFieldProps) => {
  return (
    <PickerField<ShipCode | undefined>
      name={name}
      testID={testID}
      label={label}
      value={value}
      choices={ShipCodeHelpers.all}
      getTitle={getTitle}
      disabled={disabled}
    />
  );
};
