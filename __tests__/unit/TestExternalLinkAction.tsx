import {
  createNavigatorFactory,
  NavigationContainer,
  type NavigationState,
  StackRouter,
  TabRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import React, {type PropsWithChildren} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {useLeaveCallScreen} from '#src/Hooks/Call/useLeaveCallScreen';
import {AppPaths} from '#src/Libraries/AppPaths';
import {navigationLinking} from '#src/Libraries/Linking';
import {navigationRef} from '#src/Libraries/NavigationRef';
import {openPath} from '#src/Libraries/OpenPath';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

/*
 * A link or path is delivered to a real container, and each case asserts where the user ends up. Checking only the
 * action the app returns misses who React Navigation sends it to.
 *
 * The call screens are on the root stack, over the tabs, so a call covers the whole window and ending it returns the
 * user to exactly where they were.
 */

/**
 * A navigator with the given router that renders every screen it holds and nothing else. Like a real stack, a screen
 * covered by another stays mounted and keeps the state of what it nests.
 */
const createNavigator = (router: typeof StackRouter | typeof TabRouter) => {
  const Navigator = ({children}: PropsWithChildren) => {
    const {state, descriptors, NavigationContent} = useNavigationBuilder(router as typeof StackRouter, {children});
    return (
      <NavigationContent>
        {state.routes.map(route => (
          <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
        ))}
      </NavigationContent>
    );
  };
  // `any` params: the screens here are only names.
  return createNavigatorFactory(Navigator)() as unknown as {
    Navigator: React.ComponentType<PropsWithChildren>;
    Screen: React.ComponentType<{name: string; component: React.ComponentType}>;
  };
};

const RootStack = createNavigator(StackRouter);
const Tabs = createNavigator(TabRouter);
const TabStack = createNavigator(StackRouter);

const Empty = () => null;

let leaveCallScreen: () => void;

/** A call screen that hands out its way to close itself. */
const CallScreen = () => {
  leaveCallScreen = useLeaveCallScreen();
  return null;
};

const HomeStack = () => (
  <TabStack.Navigator>
    <TabStack.Screen name={'MainScreen'} component={Empty} />
    <TabStack.Screen name={'AboutTricordarrScreen'} component={Empty} />
    <TabStack.Screen name={'KrakenTalkHelpScreen'} component={Empty} />
  </TabStack.Navigator>
);

const SeamailStack = () => (
  <TabStack.Navigator>
    <TabStack.Screen name={'SeamailListScreen'} component={Empty} />
    <TabStack.Screen name={'KrakenTalkHelpScreen'} component={Empty} />
  </TabStack.Navigator>
);

const Content = () => (
  <Tabs.Navigator>
    <Tabs.Screen name={'HomeTab'} component={HomeStack} />
    <Tabs.Screen name={'SeamailTab'} component={SeamailStack} />
  </Tabs.Navigator>
);

const CALL_ID = 'B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12';
const CALL_PATH = `phonecall/${CALL_ID}/from/${CALL_ID}/sam`;

let deliver: (url: string) => void;
let renderer: ReactTestRenderer;

/** Start the app on Today, or on `initialPath`, with the root stack's screens as the app registers them. */
const startApp = (initialPath?: string) => {
  act(() => {
    renderer = create(
      <NavigationContainer
        ref={navigationRef}
        linking={{
          prefixes: ['tricordarr://'],
          config: navigationLinking.config,
          getInitialURL: () => (initialPath ? `tricordarr://${initialPath}` : null),
          subscribe: listener => {
            deliver = listener;
            return () => {};
          },
        }}>
        <RootStack.Navigator>
          <RootStack.Screen name={'RootContentScreen'} component={Content} />
          <RootStack.Screen name={'KrakenTalkCreateScreen'} component={Empty} />
          <RootStack.Screen name={'KrakenTalkReceiveScreen'} component={CallScreen} />
          <RootStack.Screen name={'KrakenTalkActiveCallScreen'} component={Empty} />
          <RootStack.Screen name={'KrakenTalkHelpScreen'} component={Empty} />
        </RootStack.Navigator>
      </NavigationContainer>,
    );
  });
};

const openLink = (path: string) => act(() => deliver(`tricordarr://${path}`));
const open = (...args: Parameters<typeof openPath>) =>
  act(() => {
    openPath(...args);
  });
const goBack = () => act(() => navigationRef.goBack());

const rootState = () => navigationRef.getRootState();

/** The root stack's screens, bottom to top. */
const rootRoutes = () => rootState().routes.map(route => route.name);

/** The focused tab and screen, once nothing covers the tabs. */
const tabLocation = () => {
  const content = rootState().routes[0].state as NavigationState;
  return `${content.routes[content.index].name}/${navigationRef.getCurrentRoute()?.name}`;
};

describe('a call', () => {
  afterEach(() => act(() => renderer.unmount()));

  it('rings over the tabs, and declining returns to the same screen of the same tab', () => {
    startApp();
    open(AppPaths.aboutTricordarr());
    expect(tabLocation()).toBe('HomeTab/AboutTricordarrScreen');

    openLink(CALL_PATH);
    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkReceiveScreen']);

    goBack();
    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('HomeTab/AboutTricordarrScreen');
  });

  it('declined in an app it started, leaves the tabs in its place', () => {
    startApp(CALL_PATH);
    expect(rootRoutes()).toEqual(['KrakenTalkReceiveScreen']);

    act(() => leaveCallScreen());

    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('HomeTab/MainScreen');
  });

  it('closes itself back to the screen beneath', () => {
    startApp();
    open(AppPaths.aboutTricordarr());
    openLink(CALL_PATH);

    act(() => leaveCallScreen());

    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('HomeTab/AboutTricordarrScreen');
  });

  it('replaces the ringing screen when answered, and ending it returns to where the user was', () => {
    startApp();
    open(AppPaths.seamailList());
    openLink(CALL_PATH);

    open(AppPaths.krakenTalkActiveCall({callID: CALL_ID}), {mode: 'replace'});
    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkActiveCallScreen']);

    goBack();
    expect(tabLocation()).toBe('SeamailTab/SeamailListScreen');
  });

  it('is placed over the tabs from a screen inside one', () => {
    startApp();
    open(AppPaths.aboutTricordarr());

    open(AppPaths.krakenTalkCreate({initialUserID: CALL_ID}));
    open(AppPaths.krakenTalkActiveCall({callID: CALL_ID}), {mode: 'replace'});
    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkActiveCallScreen']);

    goBack();
    expect(tabLocation()).toBe('HomeTab/AboutTricordarrScreen');
  });

  it('opens its help over the call, and Back returns to the call', () => {
    startApp();
    openLink(CALL_PATH);

    open(AppPaths.krakenTalkHelp());
    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkReceiveScreen', 'KrakenTalkHelpScreen']);

    goBack();
    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkReceiveScreen']);
  });

  it('returns to the call screen below instead of stacking a second one', () => {
    startApp();
    openLink(CALL_PATH);
    open(AppPaths.krakenTalkActiveCall({callID: CALL_ID}), {mode: 'replace'});
    open(AppPaths.krakenTalkHelp());

    open(AppPaths.krakenTalkActiveCall({callID: CALL_ID}), {mode: 'popToOrPush'});

    expect(rootRoutes()).toEqual(['RootContentScreen', 'KrakenTalkActiveCallScreen']);
  });

  it('gives way to a link to another screen, without a second set of tabs on top of it', () => {
    startApp();
    openLink(CALL_PATH);

    openLink('phonecall/help');

    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('SeamailTab/KrakenTalkHelpScreen');
  });

  it('gives way to a content screen, which opens in its tab because the root stack cannot take it', () => {
    startApp();
    open(AppPaths.seamailList());
    openLink(CALL_PATH);

    open(AppPaths.aboutTricordarr());

    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('HomeTab/AboutTricordarrScreen');
  });

  it('gives way to a tab opened from code outside any screen, without a second set of tabs on top of it', () => {
    startApp();
    open(AppPaths.seamailList());
    openLink(CALL_PATH);

    open(AppPaths.home());

    expect(rootRoutes()).toEqual(['RootContentScreen']);
    expect(tabLocation()).toBe('HomeTab/MainScreen');
  });
});
