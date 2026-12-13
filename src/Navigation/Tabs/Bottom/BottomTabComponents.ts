import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {type NavigatorScreenParams, useNavigation} from '@react-navigation/native';

import type {DestinationTabName} from '#src/Libraries/Drawer/Destinations';
import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import type {DestinationStackParamList} from '#src/Navigation/Stacks/Destination/DestinationStackComponents';
import type {ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import type {LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import type {ScheduleStackParamList} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';

/**
 * This is where we define the root tabs and associate each one with its relevant
 * navigation param list. Besides the five main tabs there is one hidden tab per drawer destination
 * (`PhotostreamDestination` and the rest, Layout.md section 7.2), never listed in a tab bar.
 */
export type BottomTabParamList = {
  HomeTab: NavigatorScreenParams<MainStackParamList>;
  SeamailTab: NavigatorScreenParams<ChatStackParamList>;
  ScheduleTab: NavigatorScreenParams<ScheduleStackParamList>;
  ForumsTab: NavigatorScreenParams<ForumStackParamList>;
  LfgTab: NavigatorScreenParams<LfgStackParamList>;
} & Record<DestinationTabName, NavigatorScreenParams<DestinationStackParamList>>;

export enum BottomTabComponents {
  homeTab = 'HomeTab',
  seamailTab = 'SeamailTab',
  forumsTab = 'ForumsTab',
  scheduleTab = 'ScheduleTab',
  lfgTab = 'LfgTab',
}

export const useBottomTabNavigator = () => useNavigation<BottomTabNavigationProp<BottomTabParamList>>();
