import React, {PropsWithChildren} from 'react';

import {FormView} from '#src/Components/Forms/FormView';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';

interface FormSectionProps extends PropsWithChildren {
  title: string;
}

/**
 * A titled group of form items for settings-style screens: a full-width subheader followed by a FormView.
 */
export const FormSection = ({title, children}: FormSectionProps) => {
  return (
    <ListSection>
      <ListSubheader>{title}</ListSubheader>
      <FormView>{children}</FormView>
    </ListSection>
  );
};
