import {
  CommonActions,
  createNavigationContainerRef,
  createNavigatorFactory,
  NavigationContainer,
  type ParamListBase,
  type StackNavigationState,
  StackRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import {Formik, type FormikProps} from 'formik';
import React from 'react';
import {Alert} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {UnsavedChangesGuardField} from '#src/Components/Forms/Fields/UnsavedChangesGuardField';
import {leaveWithoutAsking} from '#src/Libraries/UnsavedWork';

interface Values {
  recap: string;
}

/** The least of a stack: it draws its last route, and draws it afresh when `layout` changes, as a split view does. */
const MiniStack = ({children, layout}: {children: React.ReactNode; layout: string}) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder<
    StackNavigationState<ParamListBase>,
    any,
    any,
    any,
    any
  >(StackRouter, {children});
  const route = state.routes[state.index];
  return (
    <NavigationContent>
      <React.Fragment key={`${layout}-${route.key}`}>{descriptors[route.key].render()}</React.Fragment>
    </NavigationContent>
  );
};
const Stack = createNavigatorFactory(MiniStack)() as any;

let form: FormikProps<Values>;
let isSaved = false;
const List = () => null;
const Form = () => (
  <Formik<Values> initialValues={{recap: ''}} onSubmit={() => {}}>
    {props => {
      form = props;
      return <UnsavedChangesGuardField isSaved={isSaved} restore={true} />;
    }}
  </Formik>
);

const ref = createNavigationContainerRef<any>();
const App = ({layout}: {layout: string}) => (
  <NavigationContainer ref={ref}>
    <Stack.Navigator layout={layout}>
      <Stack.Screen name={'List'} component={List} />
      <Stack.Screen name={'Form'} component={Form} />
    </Stack.Navigator>
  </NavigationContainer>
);

let tree: ReactTestRenderer;
let alert: jest.SpyInstance;
const openEvent = () => (ref.getCurrentRoute()?.params as {event: string} | undefined)?.event;

/** What a tap on a row in the list pane does: a reset that puts another form in place of the open one. */
const pick = (event: string) =>
  act(async () => {
    ref.dispatch((state: any) =>
      CommonActions.reset({...state, index: 1, routes: [state.routes[0], {name: 'Form', params: {event}}]}),
    );
  });
const type = (recap: string) =>
  act(async () => {
    await form.setFieldValue('recap', recap);
  });
const pressAlertButton = (text: string) =>
  act(async () => {
    alert.mock.lastCall[2].find((button: {text: string}) => button.text === text).onPress?.();
  });

beforeEach(async () => {
  isSaved = false;
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await act(async () => {
    tree = create(<App layout={'split'} />);
  });
  await pick('first');
});

afterEach(async () => {
  await act(async () => tree.unmount());
  alert.mockRestore();
});

describe('UnsavedChangesGuardField', () => {
  it('lets an untouched form be replaced without asking', async () => {
    await pick('second');
    expect(alert).not.toHaveBeenCalled();
    expect(openEvent()).toBe('second');
  });

  it('asks before another pick replaces a changed form, and keeps the form', async () => {
    await type('It went well');
    await pick('second');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(openEvent()).toBe('first');
    expect(form.values.recap).toBe('It went well');
  });

  it('goes on to the other pick after Discard, with an empty form', async () => {
    await type('It went well');
    await pick('second');
    await pressAlertButton('Discard');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(openEvent()).toBe('second');
    expect(form.values.recap).toBe('');
  });

  it('asks before going back', async () => {
    await type('It went well');
    await act(async () => ref.goBack());
    expect(alert).toHaveBeenCalledTimes(1);
    expect(openEvent()).toBe('first');
  });

  it('does not count a field that was entered and left as it was', async () => {
    await act(async () => {
      await form.setFieldTouched('recap', true);
    });
    await act(async () => ref.goBack());
    expect(alert).not.toHaveBeenCalled();
    expect(ref.getCurrentRoute()?.name).toBe('List');
  });

  it('lets a form that is submitting close itself without asking', async () => {
    await type('It went well');
    await act(async () => form.setSubmitting(true));
    await act(async () => ref.goBack());
    expect(alert).not.toHaveBeenCalled();
    expect(ref.getCurrentRoute()?.name).toBe('List');
  });

  it('lets a screen leave without asking once, when it says so', async () => {
    await type('It went well');
    await act(async () => {
      leaveWithoutAsking();
      ref.goBack();
    });
    expect(alert).not.toHaveBeenCalled();
    expect(ref.getCurrentRoute()?.name).toBe('List');

    await pick('second');
    await type('Another recap');
    await act(async () => ref.goBack());
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('closes a saved form without asking', async () => {
    await type('It went well');
    isSaved = true;
    await type('It went very well');
    await act(async () => ref.goBack());
    expect(alert).not.toHaveBeenCalled();
    expect(ref.getCurrentRoute()?.name).toBe('List');
  });

  it('keeps the changes, and still asks, when the layout mounts the form again', async () => {
    await type('It went well');
    await act(async () => tree.update(<App layout={'single'} />));
    expect(form.values.recap).toBe('It went well');
    await act(async () => ref.goBack());
    expect(alert).toHaveBeenCalledTimes(1);
  });
});
