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
  getShownDetail,
  openFromLink,
  openFromListPane,
  openMainFromSidePane,
  type PaneRoute,
  routeHasID,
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

  it('is the Server Admin menu and the feedback lists, and not the other pages it opens', () => {
    expect(['AdminScreen', 'AdminEventFeedbackScreen', 'AdminEventFeedbackReportsScreen'].every(isListRoute)).toBe(
      true,
    );
    expect(
      [
        'AdminServerSettingsScreen',
        'AdminEventFeedbackReportScreen',
        'AdminEventFeedbackStatsScreen',
        'AdminDiscordRegCodeScreen',
      ].some(isListRoute),
    ).toBe(false);
  });

  it('opens a feedback report beside the responses, which take the list pane with Back', () => {
    const feedback = route('AdminEventFeedbackScreen');
    const reports = route('AdminEventFeedbackReportsScreen');
    const report = route('AdminEventFeedbackReportScreen');
    expect(view([route('AdminScreen'), feedback, reports, report])).toEqual({
      list: 'AdminEventFeedbackReportsScreen',
      listHasBack: true,
      detail: 'AdminEventFeedbackReportScreen',
      detailHasBack: false,
      narrow: 'AdminEventFeedbackReportScreen',
    });
    expect(
      names(openFromListPane([route('AdminScreen'), feedback, reports, report], route(report.name), isListRoute)),
    ).toEqual(['AdminScreen', feedback.name, reports.name, report.name]);
  });

  it('is the events a host can give feedback for, and not the form', () => {
    expect(isListRoute('EventFeedbackSelectScreen')).toBe(true);
    expect(isListRoute('EventFeedbackFormScreen')).toBe(false);
  });

  it('is the Quartermastarr board, and not an item or its forms', () => {
    expect(isListRoute('QuartermasterListScreen')).toBe(true);
    expect(['QuartermasterItemScreen', 'QuartermasterCreateScreen', 'QuartermasterEditScreen'].some(isListRoute)).toBe(
      false,
    );
  });

  it('is the dining venues, and opens a menu beside them in place of the last', () => {
    expect(isListRoute('DiningMenusScreen')).toBe(true);
    expect(['DiningVenueScreen', 'DiningMenuScreen'].some(isListRoute)).toBe(false);
    const venues = route('DiningMenusScreen');
    const opened = openFromListPane([venues], route('DiningMenuScreen', 'breakfast'), isListRoute);
    expect(view(opened)).toEqual({
      list: 'DiningMenusScreen',
      listHasBack: false,
      detail: 'DiningMenuScreen',
      detailHasBack: false,
      narrow: 'DiningMenuScreen',
    });
    expect(names(openFromListPane(opened, route('DiningMenuScreen', 'dinner'), isListRoute))).toEqual([
      'DiningMenusScreen',
      'dinner',
    ]);
  });

  it('is the Moderator home and the queues it opens, and not a moderate screen or the guide', () => {
    expect(
      ['ModeratorHomeScreen', 'ModeratorReportsScreen', 'ModeratorLogScreen', 'ModerateMicroKaraokeSongsScreen'].every(
        isListRoute,
      ),
    ).toBe(true);
    expect(
      [
        'ModerateForumPostScreen',
        'ModerateForumThreadScreen',
        'ModerateLfgScreen',
        'ModerateProfileScreen',
        'ModerateUserScreen',
        'ModerateMicroKaraokeSongScreen',
        'ModeratorGuideScreen',
      ].some(isListRoute),
    ).toBe(false);
  });

  it('opens a reported post beside the reports, and the next report in its place', () => {
    const home = route('ModeratorHomeScreen');
    const reports = route('ModeratorReportsScreen');
    const post = route('ModerateForumPostScreen');
    const author = route('ModerateUserScreen');
    const opened = openFromListPane([home, reports], post, isListRoute);
    expect(view(opened)).toEqual({
      list: 'ModeratorReportsScreen',
      listHasBack: true,
      detail: 'ModerateForumPostScreen',
      detailHasBack: false,
      narrow: 'ModerateForumPostScreen',
    });
    // Moderate User from the post pushes over it in the detail pane; the next report replaces both.
    const lfg = route('ModerateLfgScreen');
    expect(names(openFromListPane([...opened, author], lfg, isListRoute))).toEqual([
      'ModeratorHomeScreen',
      'ModeratorReportsScreen',
      'ModerateLfgScreen',
    ]);
    // Back in the list pane keeps the post open beside the Moderator home.
    expect(names(closeListRoute(opened, reports.key, isListRoute))).toEqual([
      'ModeratorHomeScreen',
      'ModerateForumPostScreen',
    ]);
  });

  it('pushes a moderate screen opened from a thread over it, with Back to the thread', () => {
    const forum = [categories, eventForums, thread];
    expect(view([...forum, route('ModerateForumPostScreen')])).toEqual({
      list: 'ForumCategoryScreen',
      listHasBack: true,
      detail: 'ModerateForumPostScreen',
      detailHasBack: true,
      narrow: 'ModerateForumPostScreen',
    });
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

  it('is the event search and the events in a room, which show the schedule grid', () => {
    expect(['EventSearchScreen', 'EventLocationScreen'].every(isMainRoute)).toBe(true);
    expect(['EventSearchScreen', 'EventLocationScreen'].some(isListRoute)).toBe(false);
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

  it('opens the search in the main pane with Back, and a result beside it', () => {
    const search = route('EventSearchScreen');
    const stack = openFromListPane(openFromListPane([schedule], search, isMainRoute), eventA, isMainRoute);
    expect(getPaneView(stack, isMainRoute)).toMatchObject({
      list: 'EventSearchScreen',
      listHasBack: true,
      detail: 'EventScreen',
      detailHasBack: false,
    });
  });

  it("opens an event's room in the main pane and keeps the event open beside it", () => {
    const room = route('EventLocationScreen');
    const stack = openMainFromSidePane([schedule, eventA], room, isMainRoute);
    expect(names(stack)).toEqual(['ScheduleDayScreen', 'EventLocationScreen', 'eventA']);
    expect(getPaneView(stack, isMainRoute)).toMatchObject({
      list: 'EventLocationScreen',
      listHasBack: true,
      detail: 'EventScreen',
      detailHasBack: false,
      narrow: 'EventScreen',
    });
    // An event picked from the room's grid replaces the one open beside it.
    expect(names(openFromListPane(stack, eventB, isMainRoute))).toEqual([
      'ScheduleDayScreen',
      'EventLocationScreen',
      'eventB',
    ]);
    // Back in the main pane returns to the day, and the event stays open.
    expect(names(closeListRoute(stack, 'EventLocationScreen', isMainRoute))).toEqual(['ScheduleDayScreen', 'eventA']);
  });

  it('keeps what is stacked in the side pane when a room opens beside it', () => {
    const room = route('EventLocationScreen');
    expect(names(openMainFromSidePane([schedule, eventA, forum], room, isMainRoute))).toEqual([
      'ScheduleDayScreen',
      'EventLocationScreen',
      'eventA',
      'ForumThreadScreen',
    ]);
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

describe('getShownDetail', () => {
  it('is the last detail, so a chat under its details is not shown', () => {
    expect(getShownDetail([seamail, chatA], isListRoute)).toBe(chatA);
    expect(getShownDetail([seamail, chatA, details], isListRoute)).toBe(details);
    expect(getShownDetail([seamail, chatA, chatB], isListRoute)).toBe(chatB);
  });

  it('is nothing while only lists are open', () => {
    expect(getShownDetail([seamail], isListRoute)).toBeUndefined();
    expect(getShownDetail([categories, general], isListRoute)).toBeUndefined();
  });
});

describe('routeHasID', () => {
  const has = (r: Parameters<typeof routeHasID>[0]) => routeHasID(r, ['SeamailChatScreen'], 'fezID', 'ABC');

  it('matches the screen and the ID in any letter case', () => {
    expect(has({name: 'SeamailChatScreen', params: {fezID: 'abc'}})).toBe(true);
  });

  it('does not match another ID, another screen, or no params or route', () => {
    expect(has({name: 'SeamailChatScreen', params: {fezID: 'DEF'}})).toBe(false);
    expect(has({name: 'FezChatDetailsScreen', params: {fezID: 'ABC'}})).toBe(false);
    expect(has({name: 'SeamailChatScreen'})).toBe(false);
    expect(has(undefined)).toBe(false);
  });
});
