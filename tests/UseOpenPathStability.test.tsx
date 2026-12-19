import React, {useContext} from 'react';
import {act, create} from 'react-test-renderer';

import {type PublishedTabBarProps, TabBarPropsContext} from '#src/Context/Contexts/TabBarPropsContext';
import {TabBarPropsProvider} from '#src/Context/Providers/TabBarPropsProvider';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';

// The real navigation hooks need a container; useOpenPath only needs a stable `navigation` here.
const mockNavigation = {dispatch: jest.fn(), getState: jest.fn()};
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useFocusEffect: jest.fn(),
  CommonActions: {navigate: jest.fn(), goBack: jest.fn()},
  StackActions: {},
  getStateFromPath: jest.fn(),
  getActionFromState: jest.fn(),
  findFocusedRoute: jest.fn(),
}));
jest.mock('#src/Libraries/OpenPath', () => ({executePathPlan: jest.fn(), planPath: jest.fn()}));
jest.mock('#src/Libraries/Navigation', () => ({emitTabPress: jest.fn(), navigateToDestinationTab: jest.fn()}));
jest.mock('#src/Libraries/ScrollToTop', () => ({requestScrollToTopOfRoute: jest.fn()}));
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

let renders = 0;
const identities = new Set<unknown>();

/** Stands in for any of the ~200 rows, cards and menus that call `useOpenPath`. */
const Row = () => {
  const openPath = useOpenPath();
  renders += 1;
  identities.add(openPath);
  return null;
};

let publish: (props: PublishedTabBarProps | undefined) => void = () => {};
const Publisher = () => {
  publish = useContext(TabBarPropsContext).setTabBarProps;
  return null;
};

const tabProps = (key: string) => ({navigation: {}, state: {key, history: []}, descriptors: {}}) as never;

describe('useOpenPath', () => {
  it('keeps one identity and does not re-render its host when the tab navigator publishes new state', () => {
    let tree!: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <TabBarPropsProvider>
          <Publisher />
          {Array.from({length: 50}, (_, i) => (
            <Row key={i} />
          ))}
        </TabBarPropsProvider>,
      );
    });
    renders = 0;
    identities.clear();
    for (const key of ['a', 'b', 'c']) {
      act(() => publish(tabProps(key)));
    }
    expect(renders).toBe(0);
    expect(identities.size).toBe(0);
    tree.unmount();
  });
});
