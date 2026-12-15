import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';
import type {LfgListEndpoint} from '#src/Types';

/** The params of every screen the stack registers, read off the route table. */
export type LfgStackParamList = ParamListFor<'common' | 'lfg'>;

/** The name of each screen the stack registers by itself, read off the route table: `LfgStackComponents.x` is `'X'`. */
export const LfgStackComponents = screenNamesOf('lfg');
export type LfgStackComponents = ScreensOf<'lfg'>;

export const useLFGStackNavigation = () => useNavigation<StackNavigationProp<LfgStackParamList>>();

export const useLFGStackRoute = () => useRoute<RouteProp<LfgStackParamList>>();

/**
 * Scroll-to-top filter for the LFG list screen when the list that just changed (joined, left,
 * edited) is showing. All includes the user's joined LFGs, so it counts alongside Joined.
 */
export const lfgJoinedListScrollFilter: {key: string; anyOf: LfgListEndpoint[]} = {
  key: 'endpoint',
  anyOf: ['all', 'joined'],
};
