import {useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {ParamListFor, ScreensOf} from '#src/Navigation/RouteTable/RouteTypes';
import {screenNamesOf} from '#src/Navigation/RouteTable/ScreenNames';

/** The params of every screen the stack registers, read off the route table. */
export type SettingsStackParamList = ParamListFor<'common' | 'settings'>;

/** The name of each screen the stack registers by itself, read off the route table: `SettingsStackScreenComponents.x` is `'X'`. */
export const SettingsStackScreenComponents = screenNamesOf('settings');
export type SettingsStackScreenComponents = ScreensOf<'settings'>;

export const useSettingsStack = () => useNavigation<StackNavigationProp<SettingsStackParamList>>();
