import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {LfgListParams, LfgSearchParams} from '#src/Navigation/RouteParams/LfgRouteParams';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {LfgListEndpoint} from '#src/Types';

export type LfgStackParamList = CommonStackParamList & {
  LfgListScreen: LfgListParams;
  LfgSearchScreen: LfgSearchParams;
};

export enum LfgStackComponents {
  lfgListScreen = 'LfgListScreen',
  lfgCreateScreen = 'LfgCreateScreen',
  lfgSearchScreen = 'LfgSearchScreen',
}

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
