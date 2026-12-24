import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor} from '#src/Navigation/RouteTable/RouteTypes';

/** The params of every screen the stack registers, read off the route table. */
export type ChatStackParamList = ParamListFor<'common' | 'chat'>;

export const useChatStack = () => useNavigation<StackNavigationProp<ChatStackParamList>>();
