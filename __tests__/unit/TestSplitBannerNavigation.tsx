import {createNavigatorFactory, NavigationContainer, TabRouter, useNavigationBuilder} from '@react-navigation/native';
import React, {type PropsWithChildren} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {createSidePaneStackNavigator, createSplitStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
jest.mock('@react-navigation/stack', () => ({
  StackView: ({state, descriptors}: any) => state.routes.map((route: any) => descriptors[route.key].render()),
}));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({top: 0, right: 0, bottom: 0, left: 0}),
}));
jest.mock('#src/Hooks/Layout/useAvailableWidth', () => ({useAvailableWidth: () => 1200}));
jest.mock('#src/Libraries/Layout/ShellLayout', () => ({shouldSplitView: () => true}));
jest.mock('#src/Context/Contexts/ThemeContext', () => ({
  useAppTheme: () => ({theme: {colors: {outlineVariant: 'grey'}}}),
}));
jest.mock('#src/Context/Contexts/ErrorHandlerContext', () => ({useErrorHandler: () => ({hasUnsavedWork: false})}));
jest.mock('#src/Context/Providers/FormFactorWidthProvider', () => ({
  FormFactorWidthProvider: ({children}: any) => children,
}));
jest.mock('#src/Navigation/Split/EmptyPane', () => ({EmptyPane: () => null}));
jest.mock('#src/Navigation/Split/DetailPaneCloseButton', () => ({DetailPaneCloseButton: () => null}));
jest.mock('#src/Navigation/Split/ListPaneBackButton', () => ({ListPaneBackButton: () => null}));
jest.mock('#src/Components/Views/Warnings/UnsavedChangesWarningView', () => ({UnsavedChangesWarningView: () => null}));
jest.mock('#src/Components/Views/Warnings/BaseWarningView', () => ({BaseWarningView: () => null}));
jest.mock('#src/Hooks/Outbox/useOutbox', () => ({
  useOutboxCounts: () => ({queued: 0}),
  usePendingContentEnabled: () => false,
}));
// Only the connection banner: the others need the whole app around them.
jest.mock('#src/Components/Views/Warnings/AppBanners', () => ({
  AppBanners: jest.requireActual('#src/Components/Views/Warnings/ConnectionDisruptedWarningView')
    .ConnectionDisruptedWarningView,
}));

/*
 * A split view draws the app's banners outside its screens. A tap on one still has to open its screen in the stack the
 * user is looking at, so these tap the real banner in a real navigator nested in tabs.
 */

const TabNavigator = ({children}: PropsWithChildren) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder(TabRouter, {children});
  return <NavigationContent>{descriptors[state.routes[state.index].key].render()}</NavigationContent>;
};
const Tabs = createNavigatorFactory(TabNavigator)() as unknown as {
  Navigator: React.ComponentType<PropsWithChildren>;
  Screen: React.ComponentType<{name: string; component: React.ComponentType}>;
};

const Empty = () => null;
const ListStack = createSplitStackNavigator();
const MainStack = createSidePaneStackNavigator();

const SeamailTab = () => (
  <ListStack.Navigator emptyPane={{} as any}>
    <ListStack.Screen name={'SeamailListScreen'} component={Empty} />
    <ListStack.Screen name={'SeamailChatScreen'} component={Empty} />
    <ListStack.Screen name={'ConfigServerUrlScreen'} component={Empty} />
  </ListStack.Navigator>
);

const ScheduleTab = () => (
  <MainStack.Navigator>
    <MainStack.Screen name={'ScheduleDayScreen'} component={Empty} />
    <MainStack.Screen name={'ConfigServerUrlScreen'} component={Empty} />
  </MainStack.Navigator>
);

let renderer: ReactTestRenderer;

const start = (name: string, component: React.ComponentType) =>
  act(() => {
    renderer = create(
      <NavigationContainer ref={navigationRef}>
        <Tabs.Navigator>
          <Tabs.Screen name={name} component={component} />
        </Tabs.Navigator>
      </NavigationContainer>,
    );
  });

const banner = () => renderer.root.findByType(BaseWarningView);
const tapBanner = () => act(() => banner().props.onPress());

/** The screens of the tab's stack, bottom to top. */
const stackRoutes = () => navigationRef.getRootState().routes[0].state?.routes.map(route => route.name);

describe('the connection banner of a split view', () => {
  afterEach(() => act(() => renderer.unmount()));

  it('opens the server settings beside a list, and is off while they are open', () => {
    start('SeamailTab', SeamailTab);
    expect(banner().props.disabled).toBe(false);

    tapBanner();

    expect(stackRoutes()).toEqual(['SeamailListScreen', 'ConfigServerUrlScreen']);
    expect(banner().props.disabled).toBe(true);
  });

  it('opens them over an open detail, so Back returns to it', () => {
    start('SeamailTab', SeamailTab);
    act(() => navigationRef.navigate('SeamailChatScreen' as never));

    tapBanner();
    expect(stackRoutes()).toEqual(['SeamailListScreen', 'SeamailChatScreen', 'ConfigServerUrlScreen']);

    act(() => navigationRef.goBack());
    expect(stackRoutes()).toEqual(['SeamailListScreen', 'SeamailChatScreen']);
  });

  it('opens them in the side pane of a main screen', () => {
    start('ScheduleTab', ScheduleTab);

    tapBanner();

    expect(stackRoutes()).toEqual(['ScheduleDayScreen', 'ConfigServerUrlScreen']);
  });
});
