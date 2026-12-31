import {useField, useFormikContext} from 'formik';
import React from 'react';

import {ValueRow} from '#src/Components/Forms/Fields/ValueRow';
import {SettingAnchor} from '#src/Components/Lists/SettingAnchor';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('PickerField.tsx');

interface PickerFieldProps<TData> {
  name: string;
  testID: string;
  label: string;
  value: TData | undefined;
  choices: TData[];
  getTitle: (value: TData | undefined) => string;
  addUndefinedOption?: boolean;
  onSelect?: (value: TData | undefined) => void;
  helperText?: string;
  disabled?: boolean;
}

/**
 * A choice from a menu, bound to a Formik field, as a row of a `RowGroup`: label and help on the left, the current
 * value on the right (below the label at large text sizes).
 */
// https://www.freecodecamp.org/news/typescript-generics-with-functional-react-components/
export const PickerField = <TData,>({
  name,
  testID,
  label,
  value,
  choices,
  getTitle,
  addUndefinedOption = false,
  onSelect,
  helperText,
  disabled,
}: PickerFieldProps<TData>) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {setFieldValue, isSubmitting} = useFormikContext();
  const [_, meta] = useField<TData>(name);

  const handleSelect = (newValue: TData | undefined) => {
    logger.debug('Selecting value', newValue);
    void setFieldValue(name, newValue);
    closeMenu();
    if (onSelect) {
      onSelect(newValue);
    }
  };

  // AppMenu caps the height and scrolls (a raw Paper Menu clips long lists), opens with the
  // current value in view, and bridges portal contexts itself. Paper lines the menu up with the
  // edges of its anchor, so the anchor is the value the menu belongs beside, though the whole row opens it.
  const renderMenu = (anchor: React.ReactNode) => (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={anchor} anchorPosition={'bottom'}>
      {choices.map((item, index) => (
        <SelectableMenuItem
          key={index}
          title={getTitle(item)}
          selected={item === value}
          onPress={() => handleSelect(item)}
        />
      ))}
      {addUndefinedOption && (
        <SelectableMenuItem title={'None'} selected={value === undefined} onPress={() => handleSelect(undefined)} />
      )}
    </AppMenu>
  );

  return (
    <SettingAnchor id={testID}>
      <ValueRow
        testID={testID}
        label={label}
        value={getTitle(value)}
        helperText={helperText}
        errorText={meta.error}
        disabled={disabled || isSubmitting}
        icon={AppIcons.chevronDown}
        onPress={openMenu}
        renderValue={renderMenu}
      />
    </SettingAnchor>
  );
};
