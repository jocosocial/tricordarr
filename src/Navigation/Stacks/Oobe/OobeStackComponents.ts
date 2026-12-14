import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type OobeStackParamList = ParamListFor<'common' | 'oobe'>;

/** The name of each screen the stack registers by itself, read off the route table: `OobeStackComponents.x` is `'X'`. */
export const OobeStackComponents = screenNamesOf('oobe');
export type OobeStackComponents = ScreensOf<'oobe'>;

export const useOobeStack = () => useNavigation<StackNavigationProp<OobeStackParamList>>();
