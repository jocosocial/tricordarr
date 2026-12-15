import type {NavigatorScreenParams} from '@react-navigation/native';
import type {z} from 'zod';

import type {NestedId, StackId, TAB_STACK} from '#src/Navigation/RouteTable/RouteSpec';
import type {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {OobeStackParamList} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import type {SettingsStackParamList} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import type {BottomTabParamList} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * The names, stacks and param types of the screens, all read off the route table (`RouteTable.ts`), so a screen is
 * written down once. See `docs/Navigation.md`, "The route table".
 */

type Routes = typeof ROUTES;

/** Every route name of the app: the keys of the route table. */
export type ScreenName = keyof Routes;

/** The stack a screen's place puts it in when its entry has no `stack`. The type-level `getRouteStacks`. */
type PlaceStack<E> = E extends {place: {kind: 'root'; navigator: 'OobeStackNavigator'}}
  ? 'oobe'
  : E extends {place: {kind: 'root'}}
    ? 'root'
    : E extends {place: {kind: 'tabRoot' | 'tab'; tab: infer T extends keyof typeof TAB_STACK}}
      ? (typeof TAB_STACK)[T]
      : E extends {place: {kind: 'settings'}}
        ? 'settings'
        : 'common';

/** The stacks that register a screen's entry. The type-level `getRouteStacks`. */
type EntryStacks<E> = E extends {stack: infer S} ? (S extends readonly (infer U)[] ? U : S) : PlaceStack<E>;

/** The screens that the stack `S` registers. */
export type ScreensOf<S extends StackId> = {
  [K in ScreenName]: S extends EntryStacks<Routes[K]> ? K : never;
}[ScreenName];

/** The param lists the screens that host a navigator take. Lazy, so a stack's list can name another's. */
interface NestedParamLists {
  settings: SettingsStackParamList;
  oobe: OobeStackParamList;
  tabs: BottomTabParamList;
}

/** The params of one entry: its schema's type, its navigator's, or `undefined` for a screen with none. */
type EntryParams<E> = E extends {nested: infer N extends NestedId}
  ? NavigatorScreenParams<NestedParamLists[N]> | undefined
  : E extends {params: infer P extends z.ZodType}
    ? z.infer<P>
    : undefined;

/** The `ParamList` of the stacks `S` together: each screen they register and its params. */
export type ParamListFor<S extends StackId> = {[K in ScreensOf<S>]: EntryParams<Routes[K]>};

/** The `lowerCamel` key a screen has in its stack's name object: `ForumThreadScreen` is `forumThreadScreen`. */
type ScreenKey<K extends string> = Uncapitalize<K>;

/** The name object of the stacks `S`: `{forumThreadScreen: 'ForumThreadScreen', ...}`. */
export type ScreenNamesOf<S extends StackId> = {[K in ScreensOf<S> as ScreenKey<K>]: K};

/** The params of one screen, as its `ParamList` entry types them (`undefined` for a screen with none). */
export type ScreenParams<K extends ScreenName> = EntryParams<Routes[K]>;
