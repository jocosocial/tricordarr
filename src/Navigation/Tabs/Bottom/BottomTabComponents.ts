import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {type NavigatorScreenParams, useNavigation} from '@react-navigation/native';

import type {ChatStackParamList} from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import type {ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import type {LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import type {MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import type {ScheduleStackParamList} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';

/**
 * This is where we define the root tabs and associate each one with its relevant
 * navigation param list.
 */
export type BottomTabParamList = {
  HomeTab: NavigatorScreenParams<MainStackParamList>;
  SeamailTab: NavigatorScreenParams<ChatStackParamList>;
  ScheduleTab: NavigatorScreenParams<ScheduleStackParamList>;
  ForumsTab: NavigatorScreenParams<ForumStackParamList>;
  LfgTab: NavigatorScreenParams<LfgStackParamList>;
  // Hidden destination tab: hosts the drawer destinations on rail chrome (Layout.md 7.4). Never in the bottom bar.
  MoreTab: NavigatorScreenParams<MainStackParamList>;
};

export enum BottomTabComponents {
  homeTab = 'HomeTab',
  seamailTab = 'SeamailTab',
  forumsTab = 'ForumsTab',
  scheduleTab = 'ScheduleTab',
  lfgTab = 'LfgTab',
  moreTab = 'MoreTab',
}

export const useBottomTabNavigator = () => useNavigation<BottomTabNavigationProp<BottomTabParamList>>();
