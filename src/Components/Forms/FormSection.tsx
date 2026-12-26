import React, {isValidElement, type PropsWithChildren, type ReactNode} from 'react';

import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {SliderRow} from '#src/Components/Forms/Fields/SliderRow';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {flattenRows, RowGroup} from '#src/Components/Lists/RowGroup';

interface FormSectionProps extends PropsWithChildren {
  title?: string;
  /** Full-width content (e.g. DataFieldListItem rows) rendered between the heading and the form body. */
  leading?: ReactNode;
}

/** Components that lay themselves out as a row of a `RowGroup`. Anything else is a form item. */
const ROW_TYPES: ReadonlySet<unknown> = new Set([
  SwitchRow,
  BooleanField,
  SliderRow,
  PickerField,
  DataFieldListItem,
  NavigationListItem,
]);

/**
 * A titled group for settings-style screens, drawn as a `RowGroup`. Switches, sliders, pickers and data or navigation
 * rows are rows of the group. Any other child (a text field, a button, a note) is a form item: a run of them shares
 * one padded `FormView` row, so a form with fields keeps its spacing.
 */
export const FormSection = ({title, leading, children}: FormSectionProps) => {
  const rows: ReactNode[] = [];
  let formItems: ReactNode[] = [];
  const flushFormItems = () => {
    if (formItems.length) {
      rows.push(<FormView key={`form-${rows.length}`}>{formItems}</FormView>);
      formItems = [];
    }
  };
  flattenRows(children).forEach(child => {
    if (isValidElement(child) && ROW_TYPES.has(child.type)) {
      flushFormItems();
      rows.push(child);
    } else {
      formItems.push(child);
    }
  });
  flushFormItems();

  return (
    <RowGroup title={title}>
      {leading}
      {rows}
    </RowGroup>
  );
};
