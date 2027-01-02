import * as Yup from 'yup';

import {EmailValidation, IntegerValidation, PasswordValidation} from '#src/Libraries/ValidationSchema';

/** The message a form would show for `value` in a field with this name and rule. */
const messageFor = (name: string, rule: Yup.AnySchema, value: unknown): string | undefined => {
  try {
    Yup.object()
      .shape({[name]: rule})
      .validateSync({[name]: value});
    return undefined;
  } catch (error) {
    return (error as Yup.ValidationError).message;
  }
};

describe('validation messages', () => {
  it('does not show the name a field has in code', () => {
    expect(messageFor('minCapacity', IntegerValidation.min(1).max(3), '1234')).toBe('Must be at most 3 characters.');
    expect(messageFor('password', PasswordValidation, 'abc')).toBe('Must be at least 6 characters.');
    expect(messageFor('email', EmailValidation, 'sam@')).toBe('Must be a valid email address.');
  });

  it('covers a rule written in a form with no message of its own', () => {
    expect(messageFor('displayName', Yup.string().optional().min(2).max(50), 'x')).toBe(
      'Must be at least 2 characters.',
    );
    expect(messageFor('hours', Yup.number().required(), undefined)).toBe('Cannot be empty.');
    expect(messageFor('hours', Yup.number().required(), 'soon')).toBe('Not a valid value.');
  });

  it('keeps a message a rule was given', () => {
    expect(messageFor('minCapacity', IntegerValidation, 'two')).toBe('Must be an integer.');
    expect(messageFor('password', PasswordValidation, undefined)).toBe('Password cannot be empty.');
  });
});
