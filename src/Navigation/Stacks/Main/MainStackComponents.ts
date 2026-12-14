import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type MainStackParamList = ParamListFor<'common' | 'main'>;

/** The name of each screen the stack registers by itself, read off the route table: `MainStackComponents.x` is `'X'`. */
export const MainStackComponents = screenNamesOf('main');
export type MainStackComponents = ScreensOf<'main'>;

export const useMainStack = () => useNavigation<StackNavigationProp<MainStackParamList>>();
