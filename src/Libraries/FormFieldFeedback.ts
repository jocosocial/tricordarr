/** What the label of a field that has to be filled in, and is still empty, ends with. */
export const REQUIRED_SUFFIX = ' (required)';

/** Whether a value counts as not filled in. */
const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

interface FieldFeedbackInput {
  error?: string;
  /** The user has been in the field and left it. */
  touched: boolean;
  /** How many times the form has been submitted. */
  submitCount: number;
  value: unknown;
  /** The value the form opened with. */
  initialValue: unknown;
  label?: string;
  /** The field is being edited and has been valid since it last showed an error. See `useFieldFeedback`. */
  isQuiet?: boolean;
}

/**
 * The label and error a field's row shows. A new form must not open covered in complaints about fields nobody has
 * reached yet, and a field must not complain while its first value is still being typed. So an error is held back
 * until the user has left the field or tried to submit. Until then the label of an empty field says it is required,
 * which is what explains a disabled submit button.
 *
 * The one error that doesn't wait is that of a value the form opened with: nobody is typing it, and held back it
 * would block the save without a word.
 *
 * Holding back while typing also hides the error Formik still reports for a moment after the first character, from
 * before the field had one.
 */
export const getFieldFeedback = ({
  error,
  touched,
  submitCount,
  value,
  initialValue,
  label,
  isQuiet = false,
}: FieldFeedbackInput) => {
  const isEmpty = isEmptyValue(value);
  const isWaiting = !touched && submitCount === 0;
  const isOpenedWith = !isEmpty && value === initialValue;
  const errorText = error && !isQuiet && (!isWaiting || isOpenedWith) ? error : undefined;
  const labelText = label && error && isWaiting && isEmpty ? `${label}${REQUIRED_SUFFIX}` : label;
  return {errorText, label: labelText};
};
