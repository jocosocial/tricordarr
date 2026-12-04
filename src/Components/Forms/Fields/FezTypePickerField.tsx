import React from 'react';

import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import type {FezType} from '#src/Enums/FezType';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';

interface FezTypePickerFieldProps {
  name: string;
  testID: string;
  label: string;
  value: FezType;
  choices?: FezType[];
}

const getTitle = (choice: FezType | undefined) => FezTypeHelpers.getLabel(choice);

export const FezTypePickerField = ({
  name,
  testID,
  label,
  value,
  choices = FezTypeHelpers.lfgTypes,
}: FezTypePickerFieldProps) => {
  return (
    <PickerField<FezType | undefined>
      name={name}
      testID={testID}
      label={label}
      value={value}
      choices={choices}
      getTitle={getTitle}
    />
  );
};
