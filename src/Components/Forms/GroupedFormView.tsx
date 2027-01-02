import {FormikContext} from 'formik';
import React, {type PropsWithChildren, useContext, useEffect} from 'react';

import {KeyboardSubmitScope} from '#src/Components/Forms/KeyboardSubmitScope';

/**
 * The root of a form: `FormSection`s that hold its fields, then a `FormView` with the submit button. It makes them one
 * form to the keyboard and adds no spacing, since the sections and the `FormView` have their own.
 *
 * It validates the form as it opens. Formik otherwise waits for the first change, and until then an empty field
 * can't say that it is required.
 */
export const GroupedFormView = ({children}: PropsWithChildren) => {
  // Read from the context directly: `useFormikContext` throws when a gallery or test renders this without a form.
  const validateForm = useContext(FormikContext)?.validateForm;

  useEffect(() => {
    void validateForm?.();
  }, [validateForm]);

  return <KeyboardSubmitScope>{children}</KeyboardSubmitScope>;
};
