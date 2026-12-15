import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type CommonStackParamList = ParamListFor<'common'>;

/** The name of each screen the stack registers by itself, read off the route table: `CommonStackComponents.x` is `'X'`. */
export const CommonStackComponents = screenNamesOf('common');
export type CommonStackComponents = ScreensOf<'common'>;

/**
 * Helper type for help screens. Needed for proper typing when calling commonNavigation.push(). Every screen named
 * `...HelpScreen`, plus the help index, the About pages and the moderator guide, which are read the same way.
 */
export type HelpScreenComponents =
  | Extract<CommonStackComponents, `${string}HelpScreen`>
  | typeof CommonStackComponents.helpIndexScreen
  | typeof CommonStackComponents.aboutTricordarrScreen
  | typeof CommonStackComponents.aboutTwitarrScreen
  | typeof CommonStackComponents.moderatorGuideScreen;

export const useCommonStack = () => useNavigation<StackNavigationProp<CommonStackParamList>>();

export const useCommonRoute = () => useRoute<RouteProp<CommonStackParamList>>();
