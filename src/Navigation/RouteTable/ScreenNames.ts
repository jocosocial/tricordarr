import {getRouteStacks, type RouteSpec, type StackId} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {ScreenNamesOf} from '#src/Navigation/RouteTable/RouteTypes';

/**
 * The name object of the stacks `stacks`, read off the route table: `CommonStackComponents.forumThreadScreen` is
 * `'ForumThreadScreen'`. Each key is the screen name with a lowercase first letter, so adding a screen to the table is
 * all it takes to name it.
 *
 * @param stacks The stacks whose screens to name.
 */
export const screenNamesOf = <const S extends StackId>(...stacks: S[]): ScreenNamesOf<S> =>
  Object.fromEntries(
    (Object.entries(ROUTES) as [string, RouteSpec][])
      .filter(([, spec]) => getRouteStacks(spec).some(stack => (stacks as StackId[]).includes(stack)))
      .map(([screen]) => [screen.charAt(0).toLowerCase() + screen.slice(1), screen]),
  ) as ScreenNamesOf<S>;
