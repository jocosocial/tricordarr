import * as Yup from 'yup';

/**
 * The messages Yup uses when a rule is given none of its own. Yup's defaults start with the name of the field in code
 * ("minCapacity must be at most 3 characters"), which means nothing to the person reading it. A form shows a message
 * under the label of its field, so these don't name the field at all.
 *
 * Yup reads a default when a rule is added to a schema, and forms build their schemas as their modules load. So this
 * module must be imported before any of them: `index.js` imports it first, and so does `ValidationSchema.ts`.
 */
Yup.setLocale({
  mixed: {
    default: 'Not a valid value.',
    required: 'Cannot be empty.',
    notType: 'Not a valid value.',
    oneOf: 'Must be one of: ${values}.',
    notOneOf: 'Must not be one of: ${values}.',
  },
  string: {
    length: 'Must be exactly ${length} characters.',
    min: 'Must be at least ${min} characters.',
    max: 'Must be at most ${max} characters.',
    matches: 'Not in the expected format.',
    email: 'Must be a valid email address.',
    url: 'Must be a valid URL.',
  },
  number: {
    min: 'Must be ${min} or more.',
    max: 'Must be ${max} or less.',
    lessThan: 'Must be less than ${less}.',
    moreThan: 'Must be more than ${more}.',
    positive: 'Must be a positive number.',
    negative: 'Must be a negative number.',
    integer: 'Must be a whole number.',
  },
  date: {
    min: 'Must be later than ${min}.',
    max: 'Must be earlier than ${max}.',
  },
  array: {
    length: 'Must have exactly ${length} items.',
    min: 'Must have at least ${min} items.',
    max: 'Must have at most ${max} items.',
  },
});
