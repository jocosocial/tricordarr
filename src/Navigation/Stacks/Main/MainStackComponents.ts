import {type NavigatorScreenParams, useNavigation} from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';

import type {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import type {CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {SettingsStackParamList} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';
import type {PerformerType} from '#src/Queries/Performer/PerformerQueries';
import type {BoardgameData} from '#src/Structs/ControllerStructs';
import type {Optional, WithScrollToTopIntent} from '#src/Types/RouteParams';

export type MainStackParamList = CommonStackParamList & {
  MainScreen: undefined;
  MainSettingsScreen: NavigatorScreenParams<SettingsStackParamList>;
  FaqScreen: undefined;
  UserDirectoryScreen: undefined;
  MainConductScreen: undefined;
  PhotostreamScreen: Optional<WithScrollToTopIntent>;
  PhotostreamImageCreateScreen: undefined;
  QuartermasterListScreen: Optional<WithScrollToTopIntent<{category?: QuartermasterCategory; mine?: boolean}>>;
  MicroKaraokeListScreen: undefined;
  MicroKaraokeSongScreen: {
    songID: number;
  };
  PerformerListScreen: {
    performerType?: PerformerType;
  };
  PerformerSearchScreen: {
    performerType?: PerformerType;
  };
  BoardgameListScreen: undefined;
  BoardgameScreen: {
    boardgame: BoardgameData;
  };
  BoardgameRecommendScreen: undefined;
  BoardgameSearchScreen: undefined;
  BoardgameExpansionsScreen: {
    boardgameID: string;
  };
  BoardgameCreateLfgScreen: {
    boardgame: BoardgameData;
  };
  KaraokePerformanceListScreen: undefined;
  KaraokeSearchScreen: undefined;
  KaraokeFavoritesListScreen: undefined;
  KaraokeLogPerformanceScreen: {
    songID: string;
    artist: string;
    songName: string;
  };
  HuntListScreen: undefined;
};

export enum MainStackComponents {
  mainScreen = 'MainScreen',
  mainSettingsScreen = 'MainSettingsScreen',
  faqScreen = 'FaqScreen',
  userDirectoryScreen = 'UserDirectoryScreen',
  conductScreen = 'MainConductScreen',
  photostreamScreen = 'PhotostreamScreen',
  quartermasterListScreen = 'QuartermasterListScreen',
  photostreamImageCreateScreen = 'PhotostreamImageCreateScreen',
  microKaraokeListScreen = 'MicroKaraokeListScreen',
  microKaraokeSongScreen = 'MicroKaraokeSongScreen',
  performerListScreen = 'PerformerListScreen',
  performerSearchScreen = 'PerformerSearchScreen',
  boardgameListScreen = 'BoardgameListScreen',
  boardgameScreen = 'BoardgameScreen',
  boardgameRecommendScreen = 'BoardgameRecommendScreen',
  boardgameSearchScreen = 'BoardgameSearchScreen',
  boardgameExpansionsScreen = 'BoardgameExpansionsScreen',
  boardgameCreateLfgScreen = 'BoardgameCreateLfgScreen',
  karaokePerformanceListScreen = 'KaraokePerformanceListScreen',
  karaokeSearchScreen = 'KaraokeSearchScreen',
  karaokeFavoritesListScreen = 'KaraokeFavoritesListScreen',
  karaokeLogPerformanceScreen = 'KaraokeLogPerformanceScreen',
  huntListScreen = 'HuntListScreen',
}

export const useMainStack = () => useNavigation<StackNavigationProp<MainStackParamList>>();
