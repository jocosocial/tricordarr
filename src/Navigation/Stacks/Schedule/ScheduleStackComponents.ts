import {type RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor} from '#src/Navigation/RouteTable/RouteTypes';

/** The params of every screen the stack registers, read off the route table. */
export type ScheduleStackParamList = ParamListFor<'common' | 'schedule'>;

export const useScheduleStackNavigation = () => useNavigation<StackNavigationProp<ScheduleStackParamList>>();

export const useScheduleStackRoute = () => useRoute<RouteProp<ScheduleStackParamList>>();
