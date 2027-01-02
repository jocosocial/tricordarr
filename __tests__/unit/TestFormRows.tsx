import {Formik} from 'formik';
import * as React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {FieldRow} from '#src/Components/Forms/Fields/FieldRow';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {ValueRow} from '#src/Components/Forms/Fields/ValueRow';
import {RowHighlightContext} from '#src/Context/Contexts/RowGroupContext';

/** What a form row shows and says in each of its states: focused, in error, disabled, and at large text sizes. */

let mockScale = 1;

jest.mock('react-native', () => ({
  Platform: {OS: 'ios'},
  Pressable: 'Pressable',
  StyleSheet: {create: (styles: object) => styles},
  TextInput: 'TextInput',
  View: 'View',
}));
jest.mock('react-native-paper', () => ({Text: 'Text', TouchableRipple: 'TouchableRipple'}));
jest.mock('#src/Components/Icons/AppIcon', () => ({AppIcon: 'AppIcon'}));
jest.mock('#src/Components/Lists/RowGroup', () => ({
  useGroupRowStacked: () => mockScale >= 1.3,
  useGroupRowStyle: () => ({paddingHorizontal: 16, paddingVertical: 10}),
}));
jest.mock('#src/Context/Contexts/StyleContext', () => ({
  useStyles: () => ({commonStyles: {flexRow: {flexDirection: 'row'}, flexColumn: {flexDirection: 'column'}}}),
}));
jest.mock('#src/Context/Contexts/TextScaleContext', () => ({useRenderedTextScale: () => mockScale}));
jest.mock('#src/Context/Contexts/ThemeContext', () => ({
  useAppTheme: () => ({
    theme: {
      colors: {
        primary: 'primary',
        error: 'error',
        onSurfaceDisabled: 'disabled',
        onSurfaceVariant: 'variant',
        onBackground: 'text',
        elevation: {level2: 'tint'},
      },
    },
  }),
}));
jest.mock('#src/Context/Providers/StyleProvider', () => ({styleDefaults: {fontSize: 16}}));

const byType = (renderer: ReactTestRenderer, type: string) =>
  renderer.root.findAllByType(type as unknown as React.ElementType);

/** The style of the text that reads exactly `text`. */
const textStyle = (renderer: ReactTestRenderer, text: string) => {
  const node = byType(renderer, 'Text').find(item => item.props.children === text);
  return node?.props.style;
};

const render = (element: React.ReactElement) => {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(element);
  });
  return renderer;
};

const renderField = (props: Partial<React.ComponentProps<typeof TextField>> = {}, error?: string, title = ' Trivia ') =>
  render(
    <Formik
      initialValues={{title}}
      initialErrors={error ? {title: error} : undefined}
      validate={() => (error ? {title: error} : {})}
      onSubmit={() => {}}>
      <TextField name={'title'} testID={'title-input'} label={'Title'} {...props} />
    </Formik>,
  );

beforeEach(() => {
  mockScale = 1;
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
    callback(0);
    return 0;
  });
});

afterEach(() => jest.restoreAllMocks());

describe('TextField', () => {
  it('marks its label while it has the keyboard, and trims when it loses it', async () => {
    const renderer = renderField();
    const input = () => byType(renderer, 'TextInput')[0];
    expect(textStyle(renderer, 'Title').color).toBe('variant');

    act(() => input().props.onFocus({}));
    expect(textStyle(renderer, 'Title').color).toBe('primary');

    await act(async () => input().props.onBlur({}));
    expect(textStyle(renderer, 'Title').color).toBe('variant');
    expect(input().props.value).toBe('Trivia');
  });

  it('holds its error until it was touched, then shows it inside the row and in its label', async () => {
    const renderer = renderField({}, 'Too short', '');
    expect(textStyle(renderer, 'Too short')).toBeUndefined();
    expect(textStyle(renderer, 'Title (required)').color).toBe('variant');

    await act(async () => byType(renderer, 'TextInput')[0].props.onBlur({}));
    expect(textStyle(renderer, 'Title').color).toBe('error');
    expect(textStyle(renderer, 'Too short').color).toBe('error');
  });

  it('clears an error as the value is fixed, and raises a new one only once the field is left', async () => {
    const renderer = render(
      <Formik
        initialValues={{title: 'Trivia'}}
        validate={values => (values.title.length < 3 ? {title: 'Too short'} : {})}
        onSubmit={() => {}}>
        <TextField name={'title'} testID={'title-input'} label={'Title'} />
      </Formik>,
    );
    const input = () => byType(renderer, 'TextInput')[0];
    const isShown = () => textStyle(renderer, 'Too short') !== undefined;
    const focus = () => act(async () => input().props.onFocus({}));
    const blur = () => act(async () => input().props.onBlur({}));
    const type = (text: string) => act(async () => input().props.onChangeText(text));

    await focus();
    await type('Tr');
    expect(isShown()).toBe(false);
    await blur();
    expect(isShown()).toBe(true);

    await focus();
    expect(isShown()).toBe(true);
    await type('Tri');
    expect(isShown()).toBe(false);
    await type('Tr');
    expect(isShown()).toBe(false);
    await blur();
    expect(isShown()).toBe(true);
  });

  it('cannot be edited while disabled', () => {
    const renderer = renderField({disabled: true});
    expect(byType(renderer, 'TextInput')[0].props.editable).toBe(false);
    expect(textStyle(renderer, 'Title').color).toBe('disabled');
  });

  it('starts a multiline field at its line count and lets it grow', () => {
    const input = byType(renderField({multiline: true, numberOfLines: 3}), 'TextInput')[0];
    expect(input.props.style.minHeight).toBe(3 * Math.ceil(16 * 1.3));
    expect(input.props.style.height).toBeUndefined();
    expect(input.props.numberOfLines).toBeUndefined();
    expect(input.props.scrollEnabled).toBe(false);
  });

  it('gives a short value the full width at large text sizes', () => {
    expect(byType(renderField({inline: true}), 'TextInput')[0].props.style.textAlign).toBe('right');
    mockScale = 1.3;
    expect(byType(renderField({inline: true}), 'TextInput')[0].props.style.textAlign).toBeUndefined();
  });
});

describe('FieldRow', () => {
  it('outlines its row of the group only while focused', () => {
    const highlight = jest.fn();
    const row = (focused: boolean) => (
      <RowHighlightContext.Provider value={highlight}>
        <FieldRow label={'Title'} focused={focused} />
      </RowHighlightContext.Provider>
    );
    const renderer = render(row(false));
    expect(highlight).not.toHaveBeenCalled();
    act(() => renderer.update(row(true)));
    expect(highlight).toHaveBeenLastCalledWith(true);
    act(() => renderer.update(row(false)));
    expect(highlight).toHaveBeenLastCalledWith(false);
  });
});

describe('ValueRow', () => {
  const row = <ValueRow testID={'time'} label={'Time'} value={'7:00 PM'} helperText={'Ship time'} onPress={() => {}} />;

  it('reads its label, value and help as one', () => {
    expect(byType(render(row), 'TouchableRipple')[0].props.accessibilityLabel).toBe('Time, 7:00 PM, Ship time');
  });

  it('puts the value below the label at large text sizes', () => {
    const direction = () => byType(render(row), 'View')[1].props.style.flexDirection;
    expect(direction()).toBe('row');
    mockScale = 1.3;
    expect(direction()).toBe('column');
  });
});
