import {
  CommonActions,
  type NavigationAction,
  StackActions,
  type StackNavigationState,
  StackRouter,
} from '@react-navigation/native';

import {
  closeListRoute,
  countListRoutes,
  getPaneView,
  openFromLink,
  openFromListPane,
  type PaneRoute,
  splitRoutes,
} from '#src/Navigation/Split/PaneModel';
import {isListRoute, isMainRoute, isTimeRoute} from '#src/Navigation/Split/Panes';
import {createSplitRouter} from '#src/Navigation/Split/SplitRouter';

/** A route of the given screen, with a key that says which one it is (`Thread` and `Thread#2`). */
const route = (name: string, key = name): PaneRoute => ({key, name});

const seamail = route('SeamailListScreen');
const chatA = route('SeamailChatScreen', 'chatA');
const chatB = route('SeamailChatScreen', 'chatB');
const details = route('FezChatDetailsScreen');
const categories = route('ForumCategoriesScreen');
const eventForums = route('ForumCategoryScreen', 'eventForums');
const general = route('ForumCategoryScreen', 'general');
const thread = route('ForumThreadScreen');

const view = (routes: PaneRoute[]) => getPaneView(routes, isListRoute);
const names = (routes: PaneRoute[]) => routes.map(r => r.key);

describe('the route table marks the list screens', () => {
  it('is the Seamail list, the categories and a category, and the thread lists a category links to', () => {
    expect(
      [
        'SeamailListScreen',
        'ForumCategoriesScreen',
        'ForumCategoryScreen',
        'ForumFavoritesScreen',
        'ForumMutesScreen',
        'ForumOwnedScreen',
        'ForumRecentScreen',
        'ForumUnreadScreen',
      ].every(isListRoute),
    ).toBe(true);
  });

  it('is the lists of users, and not a profile picked from one', () => {
    expect(['UserDirectoryScreen', 'UserFavoritesScreen', 'UsersListScreen'].every(isListRoute)).toBe(true);
    expect(isListRoute('UserProfileScreen')).toBe(false);
  });

  it('is not a chat, a thread, a form or a search, which open in the detail pane', () => {
    expect(
      [
        'SeamailChatScreen',
        'FezChatDetailsScreen',
        'ForumThreadScreen',
        'ForumThreadCreateScreen',
        'SeamailSearchScreen',
        'ForumThreadSearchScreen',
        'ForumPostSearchScreen',
        'NoSuchScreen',
      ].some(isListRoute),
    ).toBe(false);
  });
});

describe('the route table marks the main screens', () => {
  it('is the schedule, its rooms, the Day Planner, the LFG list and the performers', () => {
    expect(
      [
        'ScheduleDayScreen',
        'ScheduleRoomsScreen',
        'ScheduleDayPlannerScreen',
        'LfgListScreen',
        'PerformerListScreen',
      ].every(isMainRoute),
    ).toBe(true);
  });

  it('is not what they open', () => {
    expect(
      [
        'EventScreen',
        'LfgScreen',
        'PersonalEventScreen',
        'ScheduleOverlapScreen',
        'ForumThreadScreen',
        'PerformerScreen',
      ].some(isMainRoute),
    ).toBe(false);
  });

  it('keeps the two kinds of stack apart, so a main screen opened from a forum is a detail', () => {
    expect(isListRoute('ScheduleDayPlannerScreen')).toBe(false);
    expect(isMainRoute('ForumCategoriesScreen')).toBe(false);
  });
});

describe('the route table marks the screens that show times', () => {
  it('is the main screens of the Schedule and LFGs, and what an item of theirs opens', () => {
    expect(
      [
        'ScheduleDayScreen',
        'ScheduleRoomsScreen',
        'ScheduleDayPlannerScreen',
        'LfgListScreen',
        'EventScreen',
        'LfgScreen',
        'PersonalEventScreen',
      ].every(isTimeRoute),
    ).toBe(true);
  });

  it('is not a list with no times, so an event beside one keeps the time banner to its own pane', () => {
    expect(['SeamailListScreen', 'ForumCategoryScreen', 'ForumThreadScreen', 'NoSuchScreen'].some(isTimeRoute)).toBe(
      false,
    );
  });
});

describe('the side pane of the Schedule', () => {
  const schedule = route('ScheduleDayScreen');
  const rooms = route('ScheduleRoomsScreen');
  const eventA = route('EventScreen', 'eventA');
  const eventB = route('EventScreen', 'eventB');
  const forum = route('ForumThreadScreen');

  it('replaces the open event, and what was opened on top of it, with the next one', () => {
    expect(names(openFromListPane([schedule, eventA, forum], eventB, isMainRoute))).toEqual([
      'ScheduleDayScreen',
      'eventB',
    ]);
  });

  it('has Back from the forum to the event', () => {
    expect(getPaneView([schedule, eventA, forum], isMainRoute)).toMatchObject({
      list: 'ScheduleDayScreen',
      detail: 'ForumThreadScreen',
      detailHasBack: true,
    });
  });

  it('opens Rooms in the main pane and closes the event', () => {
    const stack = openFromListPane([schedule, eventA], rooms, isMainRoute);
    expect(getPaneView(stack, isMainRoute)).toMatchObject({list: 'ScheduleRoomsScreen', listHasBack: true});
    expect(getPaneView(stack, isMainRoute).detail).toBeUndefined();
  });

  it('keeps the event open on Back from Rooms', () => {
    expect(names(closeListRoute([schedule, rooms, eventA], 'ScheduleRoomsScreen', isMainRoute))).toEqual([
      'ScheduleDayScreen',
      'eventA',
    ]);
  });
});

describe('countListRoutes and splitRoutes', () => {
  it('count the leading run of list screens, which the first detail ends', () => {
    expect(countListRoutes([categories, eventForums, thread], isListRoute)).toBe(2);
    expect(countListRoutes([categories, thread, general], isListRoute)).toBe(1);
    expect(countListRoutes([thread], isListRoute)).toBe(0);
    expect(countListRoutes([], isListRoute)).toBe(0);
  });

  it('split a history into the two panes', () => {
    const {list, detail} = splitRoutes([categories, eventForums, thread], isListRoute);
    expect(names(list)).toEqual(['ForumCategoriesScreen', 'eventForums']);
    expect(names(detail)).toEqual(['ForumThreadScreen']);
  });
});

/**
 * One test per row of the pane table (PaneModel.png). Each starts from the history the row says came before, does what the
 * row says, and checks the stack and what each layout shows.
 */
describe('the pane table', () => {
  it('Open the Seamail tab', () => {
    expect(view([seamail])).toEqual({
      list: 'SeamailListScreen',
      listHasBack: false,
      detail: undefined,
      detailHasBack: false,
      narrow: 'SeamailListScreen',
    });
  });

  it('Tap a chat', () => {
    const stack = openFromListPane([seamail], chatA, isListRoute);
    expect(names(stack)).toEqual(['SeamailListScreen', 'chatA']);
    expect(view(stack)).toMatchObject({
      list: 'SeamailListScreen',
      detail: 'SeamailChatScreen',
      narrow: 'SeamailChatScreen',
    });
  });

  it('Tap another chat', () => {
    const stack = openFromListPane([seamail, chatA], chatB, isListRoute);
    expect(names(stack)).toEqual(['SeamailListScreen', 'chatB']);
    expect(view(stack)).toMatchObject({list: 'SeamailListScreen', detail: 'SeamailChatScreen', detailHasBack: false});
  });

  it('Tap the chat title', () => {
    // The title is in the detail pane, so it pushes onto the history as any stack does.
    const stack = [seamail, chatB, details];
    expect(view(stack)).toEqual({
      list: 'SeamailListScreen',
      listHasBack: false,
      detail: 'FezChatDetailsScreen',
      detailHasBack: true,
      narrow: 'FezChatDetailsScreen',
    });
  });

  it('Tap a chat while the details are open', () => {
    const stack = openFromListPane([seamail, chatB, details], chatA, isListRoute);
    expect(names(stack)).toEqual(['SeamailListScreen', 'chatA']);
  });

  it('Open the Forums tab', () => {
    expect(view([categories])).toEqual({
      list: 'ForumCategoriesScreen',
      listHasBack: false,
      detail: undefined,
      detailHasBack: false,
      narrow: 'ForumCategoriesScreen',
    });
  });

  it('Tap a category', () => {
    const stack = openFromListPane([categories], eventForums, isListRoute);
    expect(names(stack)).toEqual(['ForumCategoriesScreen', 'eventForums']);
    expect(view(stack)).toEqual({
      list: 'ForumCategoryScreen',
      listHasBack: true,
      detail: undefined,
      detailHasBack: false,
      narrow: 'ForumCategoryScreen',
    });
  });

  it('Tap a thread', () => {
    const stack = openFromListPane([categories, eventForums], thread, isListRoute);
    expect(names(stack)).toEqual(['ForumCategoriesScreen', 'eventForums', 'ForumThreadScreen']);
    expect(view(stack)).toEqual({
      list: 'ForumCategoryScreen',
      listHasBack: true,
      detail: 'ForumThreadScreen',
      detailHasBack: false,
      narrow: 'ForumThreadScreen',
    });
  });

  it('Tap Back in the list', () => {
    const stack = closeListRoute([categories, eventForums, thread], 'eventForums', isListRoute);
    expect(names(stack)).toEqual(['ForumCategoriesScreen', 'ForumThreadScreen']);
    // The thread stays open. A narrow window never shows the list's Back with a thread open, so it has no such row.
    expect(view(stack)).toEqual({
      list: 'ForumCategoriesScreen',
      listHasBack: false,
      detail: 'ForumThreadScreen',
      detailHasBack: false,
      narrow: 'ForumThreadScreen',
    });
  });

  it('Tap a category with a thread open', () => {
    const stack = openFromListPane([categories, thread], general, isListRoute);
    expect(names(stack)).toEqual(['ForumCategoriesScreen', 'general']);
    expect(view(stack)).toEqual({
      list: 'ForumCategoryScreen',
      listHasBack: true,
      detail: undefined,
      detailHasBack: false,
      narrow: 'ForumCategoryScreen',
    });
  });

  it('Open a link to a thread', () => {
    // From a tab that was never opened the link's own state has the categories beneath the thread.
    const fresh = [categories, thread];
    expect(view(fresh)).toMatchObject({
      list: 'ForumCategoriesScreen',
      detail: 'ForumThreadScreen',
      narrow: 'ForumThreadScreen',
    });
    // From a tab that is inside a category, the categories come back to the left.
    const linked = openFromLink([categories, eventForums], thread, isListRoute);
    expect(names(linked)).toEqual(['ForumCategoriesScreen', 'ForumThreadScreen']);
    expect(view(linked)).toMatchObject({
      list: 'ForumCategoriesScreen',
      listHasBack: false,
      detail: 'ForumThreadScreen',
    });
  });

  it('Android Back with a thread open', () => {
    const stack = [categories, eventForums, thread];
    const router = StackRouter({});
    const state = {
      stale: false,
      type: 'stack',
      key: 'stack-1',
      index: stack.length - 1,
      routeNames: ['ForumCategoriesScreen', 'ForumCategoryScreen', 'ForumThreadScreen'],
      routes: stack,
      preloadedRoutes: [],
    } as unknown as StackNavigationState<{}>;
    const next = router.getStateForAction(state, StackActions.pop(), {
      routeNames: state.routeNames,
      routeParamList: {},
      routeGetIdList: {},
    }) as StackNavigationState<{}>;
    expect(names(next.routes)).toEqual(['ForumCategoriesScreen', 'eventForums']);
    expect(view(next.routes)).toEqual({
      list: 'ForumCategoryScreen',
      listHasBack: true,
      detail: undefined,
      detailHasBack: false,
      narrow: 'ForumCategoryScreen',
    });
  });
});

describe('closeListRoute', () => {
  it('has nothing to go back to at the first list screen', () => {
    expect(names(closeListRoute([categories, thread], 'ForumCategoriesScreen', isListRoute))).toEqual([
      'ForumCategoriesScreen',
      'ForumThreadScreen',
    ]);
  });

  it('leaves a detail alone, since the list pane is not where its Back is', () => {
    expect(names(closeListRoute([categories, thread], 'ForumThreadScreen', isListRoute))).toEqual([
      'ForumCategoriesScreen',
      'ForumThreadScreen',
    ]);
  });

  it('leaves the history alone for a key that is not in it', () => {
    expect(names(closeListRoute([categories, eventForums], 'gone', isListRoute))).toEqual([
      'ForumCategoriesScreen',
      'eventForums',
    ]);
  });
});

describe('the stock router agrees with the pane rules about Back', () => {
  it('pops a list screen from below an open thread, as the Back in the list pane does', () => {
    const stack = [categories, eventForums, thread];
    const router = StackRouter({});
    const state = {
      stale: false,
      type: 'stack',
      key: 'stack-1',
      index: 2,
      routeNames: ['ForumCategoriesScreen', 'ForumCategoryScreen', 'ForumThreadScreen'],
      routes: stack,
      preloadedRoutes: [],
    } as unknown as StackNavigationState<{}>;
    const next = router.getStateForAction(
      state,
      {...StackActions.pop(), source: 'eventForums', target: 'stack-1'},
      {routeNames: state.routeNames, routeParamList: {}, routeGetIdList: {}},
    ) as StackNavigationState<{}>;
    expect(names(next.routes)).toEqual(names(closeListRoute(stack, 'eventForums', isListRoute)));
  });
});

describe('createSplitRouter', () => {
  const getId = ({params}: {params?: object}) => (params as {forumID?: string} | undefined)?.forumID;
  const options = {
    routeNames: ['ForumCategoriesScreen', 'ForumCategoryScreen', 'ForumThreadScreen'],
    routeParamList: {},
    routeGetIdList: {ForumThreadScreen: getId},
  };
  const link = CommonActions.navigate('ForumThreadScreen', {forumID: 'linked'});

  /** The history after `action` on a tab holding `stack`, drawn as two panes or as one. */
  const run = (stack: PaneRoute[], action: NavigationAction, split: boolean) => {
    const original = StackRouter({});
    const splitRouter = createSplitRouter(isListRoute);
    splitRouter.setSplit(split);
    const router = {...original, ...splitRouter.override(original)};
    const state = {
      stale: false,
      type: 'stack',
      key: 'stack-1',
      index: stack.length - 1,
      routeNames: options.routeNames,
      routes: stack,
      preloadedRoutes: [],
    } as unknown as StackNavigationState<{}>;
    const next = router.getStateForAction(state, action as never, options) as StackNavigationState<{}>;
    expect(next.index).toBe(next.routes.length - 1);
    return next.routes.map(r => r.name);
  };

  it('opens a link beside the categories, closing the category and the open thread', () => {
    expect(run([categories, eventForums, thread], link, true)).toEqual(['ForumCategoriesScreen', 'ForumThreadScreen']);
  });

  it('puts a link on top of the history when the tab is one stack', () => {
    expect(run([categories, eventForums, thread], link, false)).toEqual([
      'ForumCategoriesScreen',
      'ForumCategoryScreen',
      'ForumThreadScreen',
      'ForumThreadScreen',
    ]);
  });

  it('leaves a push inside the tab alone', () => {
    const push = StackActions.push('ForumThreadScreen', {forumID: 'pushed'});
    expect(run([categories, eventForums, thread], push, true)).toHaveLength(4);
  });
});
