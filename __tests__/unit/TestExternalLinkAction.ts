import {getStateFromPath} from '@react-navigation/native';

import {navigationLinking} from '#src/Libraries/Linking';
import {getFocusedNavigatorState} from '#src/Libraries/NavigationRef';
import {getExternalLinkAction} from '#src/Libraries/OpenPath';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
jest.mock('#src/Libraries/NavigationRef', () => ({
  getFocusedNavigatorState: jest.fn(),
  navigationRef: {isReady: () => true},
}));

const focusScreens = (routeNames: string[]) =>
  jest.mocked(getFocusedNavigatorState).mockReturnValue({routeNames, routes: [], index: 0} as never);

const actionFor = (path: string) =>
  getExternalLinkAction(getStateFromPath(path, navigationLinking.config)!, navigationLinking.config);

const CALL_PATH = 'phonecall/B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12/from/B13F1F2C-6CAC-4A33-A0AC-A19873EF5A12/sam';

describe('getExternalLinkAction', () => {
  it('opens an incoming call in the current stack', () => {
    focusScreens(['ForumCategoriesScreen', 'KrakenTalkReceiveScreen']);
    expect(actionFor(CALL_PATH)).toMatchObject({type: 'NAVIGATE', payload: {name: 'KrakenTalkReceiveScreen'}});
  });

  it('opens an incoming call in its own tab when the current screen cannot take it', () => {
    focusScreens(['OobeWelcomeScreen']);
    expect(actionFor(CALL_PATH)).toMatchObject({payload: {name: 'RootContentScreen'}});
  });

  it('leaves other links to open in their own tab', () => {
    focusScreens(['KrakenTalkReceiveScreen', 'KrakenTalkHelpScreen']);
    expect(actionFor('phonecall/help')).toMatchObject({payload: {name: 'RootContentScreen'}});
  });
});
