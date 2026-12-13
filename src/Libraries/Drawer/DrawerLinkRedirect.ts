import {DRAWER_TARGETS, type DrawerTarget, drawerTargetMatchesRoot} from '#src/Libraries/Drawer/DrawerTargets';
import {type NavChrome, navChromeUsesMoreTab} from '#src/Libraries/Layout/ShellLayout';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {RootStackComponents} from '#src/Navigation/Stacks/Root/RootStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * Pure rules for sending a deep link to a drawer destination to the hidden More tab on a tablet chrome, so it opens the
 * way a rail press does and highlights (Layout.md section 7.2). The React Navigation plumbing is `DrawerLinking`.
 */

/** The parts of a navigation state these rules read. A link's resolved state is partial, so most fields are optional. */
export interface LinkStateLike {
  routes: {
    name: string;
    params?: object;
    state?: LinkStateLike;
  }[];
}

/**
 * Params a screen assumes when a link carries none, which a destination's defining params must see. The Favorite Users
 * link (`/favorites`) has no `mode`; `UsersListScreen` reads that as `favorite`.
 */
const LINK_PARAM_DEFAULTS: Record<string, object> = {
  UsersListScreen: {mode: 'favorite'},
};

/**
 * The More tab destination a resolved route is exactly, or null. The route name must equal a drawer target's and every
 * param the target defines must match (so Favorite Users is the user list in `favorite` mode, not any user list). The
 * link's own params ride along on the result, so a query like `quartermaster?mine=true` still reaches the screen.
 * Null on a chrome without the More tab (phones keep the push onto Today's stack).
 *
 * @param screen The resolved route name.
 * @param params The resolved route params.
 * @param navChrome The chrome in force when the link is dispatched.
 */
export const getDrawerRedirectForRoute = (
  screen: string,
  params: object | undefined,
  navChrome: NavChrome,
): DrawerTarget | null => {
  if (!navChromeUsesMoreTab(navChrome)) {
    return null;
  }
  const effective = LINK_PARAM_DEFAULTS[screen] ? {...LINK_PARAM_DEFAULTS[screen], ...params} : params;
  const matches = Object.values(DRAWER_TARGETS).some(candidate =>
    drawerTargetMatchesRoot(candidate, {name: screen, params: effective}),
  );
  return matches ? {name: screen as DrawerTarget['name'], params: effective} : null;
};

/**
 * The More tab destination a link's resolved navigation state is exactly, or null. Only Today's stack counts, holding
 * the destination as its last route behind at most the stack's initial screen (what the linking config adds under it).
 * The Settings stack counts at its root screen only: a link to a settings sub-page is not the destination. Anything
 * deeper or in another tab keeps its link behavior.
 */
export const getDrawerRedirectForState = (
  state: LinkStateLike | undefined,
  navChrome: NavChrome,
): DrawerTarget | null => {
  const content = state?.routes.length === 1 ? state.routes[0] : undefined;
  if (content?.name !== RootStackComponents.rootContentScreen || content.state?.routes.length !== 1) {
    return null;
  }
  const tab = content.state.routes[0];
  if (tab.name !== BottomTabComponents.homeTab || !tab.state) {
    return null;
  }
  const stackRoutes = tab.state.routes;
  const leaf = stackRoutes[stackRoutes.length - 1];
  if (
    !leaf ||
    stackRoutes.length > 2 ||
    (stackRoutes.length === 2 && stackRoutes[0].name !== MainStackComponents.mainScreen)
  ) {
    return null;
  }
  if (leaf.name === MainStackComponents.mainSettingsScreen) {
    const inner = leaf.state?.routes;
    const isRoot = !inner || (inner.length === 1 && inner[0].name === SettingsStackScreenComponents.settings);
    return isRoot ? getDrawerRedirectForRoute(leaf.name, undefined, navChrome) : null;
  }
  return leaf.state ? null : getDrawerRedirectForRoute(leaf.name, leaf.params, navChrome);
};

/**
 * The navigation state that opens a destination in the More tab, as a link's resolved state: the tab navigator's
 * focused More tab with the destination as its only route. A cold start hydrates the app from exactly this.
 */
export const buildMoreLinkState = (target: DrawerTarget): LinkStateLike => ({
  routes: [
    {
      name: RootStackComponents.rootContentScreen,
      state: {
        routes: [{name: BottomTabComponents.moreTab, state: {routes: [{name: target.name, params: target.params}]}}],
      },
    },
  ],
});

/**
 * The destination a state built by `buildMoreLinkState` opens, or null for any other state. Lets the warm-link path
 * recognize its own rewrite, since React Navigation hands the resolved state back to it.
 */
export const getMoreLinkStateTarget = (state: LinkStateLike | undefined): DrawerTarget | null => {
  const content = state?.routes.length === 1 ? state.routes[0] : undefined;
  const tab = content?.name === RootStackComponents.rootContentScreen ? content.state?.routes[0] : undefined;
  const leaf = tab?.name === BottomTabComponents.moreTab ? tab.state?.routes[0] : undefined;
  return leaf ? {name: leaf.name as DrawerTarget['name'], params: leaf.params} : null;
};
