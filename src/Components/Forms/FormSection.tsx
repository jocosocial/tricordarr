import React, {isValidElement, type PropsWithChildren, type ReactNode} from 'react';

import {AnnouncementPostAsButtons} from '#src/Components/Buttons/SegmentedButtons/AnnouncementPostAsButtons';
import {PrivilegedAccountButtons} from '#src/Components/Buttons/SegmentedButtons/PrivilegedAccountButtons';
import {BoardgameAgePickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameAgePickerField';
import {BoardgameComplexityPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameComplexityPickerField';
import {BoardgameDurationPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameDurationPickerField';
import {BoardgameNumPlayersPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameNumPlayersPickerField';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DurationPickerField} from '#src/Components/Forms/Fields/DurationPickerField';
import {EmailTextField} from '#src/Components/Forms/Fields/EmailTextField';
import {FezTypePickerField} from '#src/Components/Forms/Fields/FezTypePickerField';
import {PersonField} from '#src/Components/Forms/Fields/PersonField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {ShipCodePickerField} from '#src/Components/Forms/Fields/ShipCodePickerField';
import {ShipTimePickerField} from '#src/Components/Forms/Fields/ShipTimePickerField';
import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {SliderRow} from '#src/Components/Forms/Fields/SliderRow';
import {StringChipsField} from '#src/Components/Forms/Fields/StringChipsField';
import {SuggestedTextField} from '#src/Components/Forms/Fields/SuggestedTextField';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {UrlTextField} from '#src/Components/Forms/Fields/UrlTextField';
import {UserChipsField} from '#src/Components/Forms/Fields/UserChipsField';
import {UsernameTextField} from '#src/Components/Forms/Fields/UsernameTextField';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {flattenRows, GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';

interface FormSectionProps extends PropsWithChildren {
  title?: string;
  /** Full-width content (e.g. DataFieldListItem rows) rendered between the heading and the form body. */
  leading?: ReactNode;
}

/** Components that lay themselves out as a row of a `RowGroup`. A new field belongs here. */
const ROW_TYPES: ReadonlySet<unknown> = new Set<unknown>([
  BoardgameAgePickerField,
  BoardgameComplexityPickerField,
  BoardgameDurationPickerField,
  BoardgameNumPlayersPickerField,
  BooleanField,
  DatePickerField,
  DurationPickerField,
  EmailTextField,
  FezTypePickerField,
  PersonField,
  PickerField,
  SecureTextField,
  ShipCodePickerField,
  ShipTimePickerField,
  SliderField,
  SliderRow,
  StringChipsField,
  SuggestedTextField,
  SwitchRow,
  TextField,
  TimePickerField,
  UrlTextField,
  UserChipsField,
  UsernameTextField,
  AnnouncementPostAsButtons,
  PrivilegedAccountButtons,
  DataFieldListItem,
  GroupContentRow,
  NavigationListItem,
]);

/**
 * A group of a form or settings screen, drawn as a `RowGroup`. Every field, and every data or navigation row, is a row
 * of the group. Any other child (an image picker, a button, a note) is a form item: a run of them shares one padded
 * `FormView` row.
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
