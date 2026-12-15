import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type ChatStackParamList = ParamListFor<'common' | 'chat'>;

/** The name of each screen the stack registers by itself, read off the route table: `ChatStackScreenComponents.x` is `'X'`. */
export const ChatStackScreenComponents = screenNamesOf('chat');
export type ChatStackScreenComponents = ScreensOf<'chat'>;

export const useChatStack = () => useNavigation<StackNavigationProp<ChatStackParamList>>();
