import type * as FormikModule from 'formik';
import * as React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {ReportContentForm} from '#src/Components/Forms/ReportContentForm';
import {LoginForm} from '#src/Components/Forms/User/LoginForm';
import {KeyboardSubmit} from '#src/Libraries/Keyboard/KeyboardSubmit';

/**
 * What Cmd+Return does on two forms where it is a decision rather than a default: it signs in, and it never sends a
 * report.
 */

let mockPassword: FormikModule.FieldHelperProps<string>;

jest.mock('react-native', () => ({
  Platform: {OS: 'ios'},
  StyleSheet: {create: (styles: object) => styles},
  View: 'View',
}));
jest.mock('react-native-paper', () => ({ActivityIndicator: 'ActivityIndicator', Button: 'Button'}));
jest.mock('#src/Components/Forms/Fields/DirtyDetectionField', () => ({DirtyDetectionField: () => null}));
jest.mock('#src/Components/Forms/Fields/TextField', () => ({TextField: () => null}));
jest.mock('#src/Components/Forms/Fields/UsernameTextField', () => ({UsernameTextField: () => null}));
// Hands the test the password's setter, standing in for typing into the field.
jest.mock('#src/Components/Forms/Fields/SecureTextField', () => ({
  SecureTextField: () => {
    mockPassword = jest.requireActual<typeof FormikModule>('formik').useField<string>('password')[2];
    return null;
  },
}));
// The rows of a section are not what is tested, and drawing them would need the whole app around the form.
jest.mock('#src/Components/Forms/FormSection', () => ({
  FormSection: ({children}: React.PropsWithChildren) => children,
}));
jest.mock('#src/Components/Lists/Items/NavigationListItem', () => ({NavigationListItem: () => null}));
jest.mock('#src/Context/Contexts/StyleContext', () => ({useStyles: () => ({commonStyles: {}})}));
jest.mock('#src/Context/Contexts/ThemeContext', () => ({useAppTheme: () => ({theme: {colors: {}}})}));
jest.mock('#src/Libraries/AppPaths', () => ({
  AppPaths: {accountRecovery: () => '/recovery', usernameLookup: () => '/lookup'},
}));
jest.mock('#src/Libraries/Logger', () => ({createLogger: () => ({warn: jest.fn()})}));

/** Focuses the form, as a focus event bubbling from one of its fields would. */
const focusForm = (renderer: ReactTestRenderer) =>
  act(() => renderer.root.findByType('View' as unknown as React.ElementType).props.onFocus({nativeEvent: {}}));

/** Presses Cmd+Return, letting Formik validate and submit. */
const pressCmdReturn = async (commit: () => void) => {
  await act(async () => KeyboardSubmit.trigger(commit));
};

describe('Cmd+Return on a form', () => {
  it('signs in once the login form is valid, and not again while signing in', async () => {
    const onSubmit = jest.fn(() => {});
    const commit = jest.fn();
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(<LoginForm onSubmit={onSubmit} initialUsername={'james'} />);
    });
    focusForm(renderer);

    await pressCmdReturn(commit);
    expect(onSubmit).not.toHaveBeenCalled();

    await act(async () => {
      await mockPassword.setValue('password');
    });
    await pressCmdReturn(commit);
    await pressCmdReturn(commit);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    act(() => renderer.unmount());
  });

  it('only commits the text of a report', async () => {
    const onSubmit = jest.fn();
    const commit = jest.fn();
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(<ReportContentForm onSubmit={onSubmit} />);
    });
    focusForm(renderer);

    await pressCmdReturn(commit);
    expect(commit).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    act(() => renderer.unmount());
  });
});
