import {createNavigatorFactory, NavigationContainer, StackRouter, useNavigationBuilder} from '@react-navigation/native';
import React, {type PropsWithChildren} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {ListPaneTitlesContext} from '#src/Context/Contexts/ListPaneTitlesContext';
import {AppPaths} from '#src/Libraries/AppPaths';
import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {type Pane, PaneContext} from '#src/Navigation/Split/Panes';
import {isRouteOfLink} from '#src/Navigation/Split/useIsOpenPath';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
jest.mock('#src/Components/Lists/ListItem', () => ({ListItem: () => null}));
jest.mock('#src/Components/Icons/AppIcon', () => ({AppIcon: () => null}));
jest.mock('#src/Components/Badges/ForumNewBadge', () => ({ForumNewBadge: () => null}));
jest.mock('#src/Hooks/UI/useOpenPath', () => ({useOpenPath: () => jest.fn()}));
jest.mock('#src/Context/Contexts/StyleContext', () => ({useStyles: () => ({commonStyles: {}})}));
jest.mock('#src/Context/Contexts/ThemeContext', () => ({
  useAppTheme: () => ({theme: {colors: {secondaryContainer: 'open'}}}),
}));

// After the mock, so the stub the item renders can be found.
const {ListItem} = jest.requireMock('#src/Components/Lists/ListItem') as {ListItem: React.ComponentType};

describe('isRouteOfLink', () => {
  it('matches the screen a path opens', () => {
    const link = resolveInAppLink(AppPaths.appearanceSettings());
    expect(isRouteOfLink({name: 'AppearanceSettingsScreen'}, link)).toBe(true);
    expect(isRouteOfLink({name: 'AccountsSettingsScreen'}, link)).toBe(false);
  });

  it('compares path params in any letter case', () => {
    const id = 'B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12';
    const link = resolveInAppLink(AppPaths.userProfile(id));
    expect(isRouteOfLink({name: 'UserProfileScreen', params: {userID: id.toLowerCase()}}, link)).toBe(true);
    expect(
      isRouteOfLink({name: 'UserProfileScreen', params: {userID: '00000000-0000-0000-0000-000000000000'}}, link),
    ).toBe(false);
  });

  it('ignores query params', () => {
    const link = resolveInAppLink(AppPaths.eventHelp({mode: 'shadow'}));
    expect(isRouteOfLink({name: 'EventHelpScreen'}, link)).toBe(true);
  });

  it('is false with nothing open or no link', () => {
    expect(isRouteOfLink(undefined, resolveInAppLink(AppPaths.appearanceSettings()))).toBe(false);
    expect(isRouteOfLink({name: 'AppearanceSettingsScreen'}, undefined)).toBe(false);
  });
});

/** A stack that renders only its first screen, the way the list pane draws the history's leading run. */
const FirstScreenNavigator = ({children}: PropsWithChildren) => {
  const {state, descriptors, NavigationContent} = useNavigationBuilder(StackRouter, {children});
  return <NavigationContent>{descriptors[state.routes[0].key].render()}</NavigationContent>;
};
const Stack = createNavigatorFactory(FirstScreenNavigator)() as unknown as {
  Navigator: React.ComponentType<PropsWithChildren>;
  Screen: React.ComponentType<{name: string; component: React.ComponentType}>;
};

const Empty = () => null;

/**
 * Renders `rows` as the Settings screen, in `pane`, with `open` (a route name) beside it when given, and returns the
 * props each row passed to its list item, by title.
 */
const renderRows = (rows: React.ReactElement, pane: Pane | undefined, open?: string) => {
  const Settings = () => <PaneContext.Provider value={pane}>{rows}</PaneContext.Provider>;
  const routes: {name: string}[] = [{name: 'SettingsScreen'}, ...(open ? [{name: open}] : [])];
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <NavigationContainer initialState={{routes, index: routes.length - 1}}>
        <Stack.Navigator>
          <Stack.Screen name={'SettingsScreen'} component={Settings} />
          <Stack.Screen name={'AppearanceSettingsScreen'} component={Empty} />
          <Stack.Screen name={'AccountsSettingsScreen'} component={Empty} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  return Object.fromEntries(
    renderer.root.findAllByType(ListItem).map(item => [item.props.title as string, item.props as Record<string, any>]),
  );
};

const ROWS = (
  <>
    <NavigationListItem title={'Accounts'} description={'Accounts help'} navPath={AppPaths.accountsSettings()} />
    <NavigationListItem title={'Appearance'} description={'Theme'} navPath={AppPaths.appearanceSettings()} />
  </>
);

describe('NavigationListItem in a split view', () => {
  it('highlights the row whose page is open in the detail pane', () => {
    const rows = renderRows(ROWS, 'list', 'AppearanceSettingsScreen');
    expect(rows.Appearance.style.backgroundColor).toBe('open');
    expect(rows.Appearance.accessibilityState).toEqual({selected: true});
    expect(rows.Accounts.style.backgroundColor).toBeUndefined();
    expect(rows.Accounts.accessibilityState).toEqual({selected: false});
  });

  it('highlights nothing while nothing is open', () => {
    const rows = renderRows(ROWS, 'list');
    expect(rows.Appearance.style.backgroundColor).toBeUndefined();
  });

  it('highlights nothing in one pane', () => {
    const rows = renderRows(ROWS, undefined, 'AppearanceSettingsScreen');
    expect(rows.Appearance.style.backgroundColor).toBeUndefined();
  });

  it('leaves out descriptions in the list pane when the screen asks for titles only', () => {
    const rows = renderRows(
      <ListPaneTitlesContext.Provider value={true}>{ROWS}</ListPaneTitlesContext.Provider>,
      'list',
    );
    expect(rows.Accounts.description).toBeUndefined();
  });

  it('keeps descriptions in the list pane of a screen that does not ask', () => {
    const rows = renderRows(ROWS, 'list');
    expect(rows.Accounts.description).toBe('Accounts help');
  });

  it('keeps descriptions in one pane even when the screen asks for titles only', () => {
    const rows = renderRows(
      <ListPaneTitlesContext.Provider value={true}>{ROWS}</ListPaneTitlesContext.Provider>,
      undefined,
    );
    expect(rows.Accounts.description).toBe('Accounts help');
  });
});
