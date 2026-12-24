import {ESLint} from 'eslint';

// With `CI=true` the TypeScript parser assumes a one-off run and lints the file on disk, not the code a case passes in.
process.env.TSESTREE_SINGLE_RUN = 'false';

/** Lint `code` as if it were the file at `filePath`, with the repo's ESLint config, and return the rule IDs reported. */
const lint = async (code: string, filePath: string): Promise<string[]> => {
  const eslint = new ESLint({cwd: process.cwd()});
  const [result] = await eslint.lintText(code, {filePath});
  return result.messages.filter(message => message.ruleId === 'no-restricted-syntax').map(message => message.message);
};

const SCREEN = 'src/Screens/Admin/AdminScreen.tsx';
const PLUMBING = 'src/Libraries/OpenPath.ts';

describe('opening a screen by name is a lint error', () => {
  jest.setTimeout(60000);

  it.each([
    ['push on a navigation object', "navigation.push('ForumThreadScreen', {forumID});"],
    ['push on a stack hook result', 'commonNavigation.push(CommonStackComponents.forumThreadScreen);'],
    ['navigate on the container ref', "navigationRef.navigate('MainScreen');"],
    ['navigate on a prop', "props.navigation.navigate('MainScreen');"],
    ['replace', 'rootNavigation.replace(RootStackComponents.rootContentScreen);'],
    ['popTo', "navigation.popTo('DailyThemesScreen');"],
    ['jumpTo', "navigation.jumpTo('HomeTab');"],
    ['a dispatched StackActions', "navigation.dispatch(StackActions.replace('LoginScreen', {mode}));"],
    ['a CommonActions action', "const action = CommonActions.navigate('HomeTab');"],
    ['a screen name held in a variable', 'navigation.push(helpScreen);'],
    ['getParent', 'navigation.getParent()?.navigate(name);'],
  ])('flags %s', async (_name, code) => {
    expect((await lint(`${code}\n`, SCREEN)).length).toBeGreaterThan(0);
  });

  it.each([
    ['an array push', 'items.push(item);'],
    ['a store dispatch', "store.dispatch({type: 'cleared'});"],
    ['goBack', 'navigation.goBack();'],
    ['setOptions', 'navigation.setOptions({title});'],
    ['openPath', 'openPath(AppPaths.forumThread(forumID));'],
  ])('allows %s', async (_name, code) => {
    expect(await lint(`${code}\n`, SCREEN)).toEqual([]);
  });

  it('exempts the navigation plumbing', async () => {
    expect(await lint("navigationRef.dispatch(StackActions.push('X'));\n", PLUMBING)).toEqual([]);
  });
});
