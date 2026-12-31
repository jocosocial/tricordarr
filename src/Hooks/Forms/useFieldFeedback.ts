import {type FieldMetaProps, useFormikContext} from 'formik';
import {useState} from 'react';

import {getFieldFeedback} from '#src/Libraries/FormFieldFeedback';

/**
 * The label and error a text field's row shows (see `getFieldFeedback`), and the handlers that tell it when the
 * field has the keyboard.
 *
 * While the field is being edited, an error it already showed goes away as soon as the value is right, but no new
 * one appears: a field must not turn red in the middle of a word. It is quiet from the moment it is valid until it
 * loses the keyboard or the form is submitted.
 */
export const useFieldFeedback = (meta: FieldMetaProps<unknown>, value: unknown, label?: string) => {
  const {submitCount} = useFormikContext();
  const [isFocused, setIsFocused] = useState(false);
  // The submit count at which the field went quiet, so a submit ends the quiet without an effect.
  const [quietSince, setQuietSince] = useState<number>();
  const isQuiet = isFocused && quietSince === submitCount;

  // Adjusted while rendering, not in an effect, so the error that follows a fix never gets a frame.
  if (isFocused && !meta.error && !isQuiet) {
    setQuietSince(submitCount);
  }

  const feedback = getFieldFeedback({
    error: meta.error,
    touched: meta.touched,
    submitCount,
    value,
    initialValue: meta.initialValue,
    label,
    isQuiet,
  });

  return {
    ...feedback,
    onFocus: () => {
      setIsFocused(true);
      setQuietSince(meta.error ? undefined : submitCount);
    },
    onBlur: () => {
      setIsFocused(false);
      setQuietSince(undefined);
    },
  };
};
