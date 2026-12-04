import React, {type PropsWithChildren, type ReactNode} from 'react';

import {FormView} from '#src/Components/Forms/FormView';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';

interface FormSectionProps extends PropsWithChildren {
  title: string;
  /** Full-width content (e.g. DataFieldListItem rows) rendered between the subheader and the form body. */
  leading?: ReactNode;
}

/**
 * A titled group of form items for settings-style screens: a full-width subheader, optional full-width leading
 * content, then a FormView.
 */
export const FormSection = ({title, leading, children}: FormSectionProps) => {
  return (
    <ListSection>
      <ListSubheader>{title}</ListSubheader>
      {leading}
      <FormView>{children}</FormView>
    </ListSection>
  );
};
