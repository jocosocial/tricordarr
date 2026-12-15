import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type ForumStackParamList = ParamListFor<'common' | 'forum'>;

/** The name of each screen the stack registers by itself, read off the route table: `ForumStackComponents.x` is `'X'`. */
export const ForumStackComponents = screenNamesOf('forum');
export type ForumStackComponents = ScreensOf<'forum'>;

export const useForumStackNavigation = () => useNavigation<StackNavigationProp<ForumStackParamList>>();

export const useForumStackRoute = () => useRoute<RouteProp<ForumStackParamList>>();
