import React from 'react';

import {withoutForeignDestinationRoots} from '#src/Navigation/Stacks/Destination/DestinationScreens';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {SettingsStackNavigator} from '#src/Navigation/Stacks/Settings/SettingsStackNavigator';
import {BoardgameCreateLfgScreen} from '#src/Screens/Boardgames/BoardgameCreateLfgScreen';
import {BoardgameExpansionsScreen} from '#src/Screens/Boardgames/BoardgameExpansionsScreen';
import {BoardgameListScreen} from '#src/Screens/Boardgames/BoardgameListScreen';
import {BoardgameRecommendScreen} from '#src/Screens/Boardgames/BoardgameRecommendScreen';
import {BoardgameScreen} from '#src/Screens/Boardgames/BoardgameScreen';
import {BoardgameSearchScreen} from '#src/Screens/Boardgames/BoardgameSearchScreen';
import {HuntListScreen} from '#src/Screens/Hunts/HuntListScreen';
import {KaraokeFavoritesListScreen} from '#src/Screens/Karaoke/KaraokeFavoritesListScreen';
import {KaraokeLogPerformanceScreen} from '#src/Screens/Karaoke/KaraokeLogPerformanceScreen';
import {KaraokePerformanceListScreen} from '#src/Screens/Karaoke/KaraokePerformanceListScreen';
import {KaraokeSearchScreen} from '#src/Screens/Karaoke/KaraokeSearchScreen';
import {FaqScreen} from '#src/Screens/Main/FaqScreen';
import {MainConductScreen} from '#src/Screens/Main/MainConductScreen';
import {MicroKaraokeListScreen} from '#src/Screens/MicroKaraoke/MicroKaraokeListScreen';
import {MicroKaraokeSongScreen} from '#src/Screens/MicroKaraoke/MicroKaraokeSongScreen';
import {PerformerListScreen} from '#src/Screens/Performer/PerformerListScreen';
import {PerformerSearchScreen} from '#src/Screens/Performer/PerformerSearchScreen';
import {PhotostreamImageCreateScreen} from '#src/Screens/Photostream/PhotostreamImageCreateScreen';
import {PhotostreamScreen} from '#src/Screens/Photostream/PhotostreamScreen';
import {QuartermasterListScreen} from '#src/Screens/Quartermaster/QuartermasterListScreen';
import {UserDirectoryScreen} from '#src/Screens/User/UserDirectoryScreen';

/**
 * The drawer destination screens that live beside Today in the Main stack: Settings, Directory, Photo Stream,
 * Performers and the rest. Shared by the Main stack and every destination tab's stack (Layout.md 7.2), so a destination opens the
 * same screen whichever hosts it. Used like CommonScreens: render the result inside a stack navigator. Only the destination
 * tab that owns a root (`ownRoot`) registers it (`withoutForeignDestinationRoots`).
 */
export const MainDestinationScreens = (Stack: {Screen: React.ComponentType<any>}, ownRoot?: string) => {
  return withoutForeignDestinationRoots(
    <>
      <Stack.Screen
        name={MainStackComponents.mainSettingsScreen}
        component={SettingsStackNavigator}
        options={{headerShown: false}}
      />
      <Stack.Screen name={MainStackComponents.faqScreen} component={FaqScreen} options={{title: 'FAQ'}} />
      <Stack.Screen
        name={MainStackComponents.userDirectoryScreen}
        component={UserDirectoryScreen}
        options={{title: 'Directory'}}
      />
      <Stack.Screen
        name={MainStackComponents.mainConductScreen}
        component={MainConductScreen}
        options={{title: 'Code of Conduct'}}
      />
      <Stack.Screen
        name={MainStackComponents.photostreamScreen}
        component={PhotostreamScreen}
        options={{title: 'Photo Stream'}}
      />
      <Stack.Screen
        name={MainStackComponents.quartermasterListScreen}
        component={QuartermasterListScreen}
        options={{title: 'Quartermastarr'}}
      />
      <Stack.Screen
        name={MainStackComponents.photostreamImageCreateScreen}
        component={PhotostreamImageCreateScreen}
        options={{title: 'Upload'}}
      />
      <Stack.Screen
        name={MainStackComponents.microKaraokeListScreen}
        component={MicroKaraokeListScreen}
        options={{title: 'Song List'}}
      />
      <Stack.Screen
        name={MainStackComponents.microKaraokeSongScreen}
        component={MicroKaraokeSongScreen}
        options={{title: 'Song'}}
      />
      <Stack.Screen
        name={MainStackComponents.performerListScreen}
        component={PerformerListScreen}
        options={{title: 'Performers'}}
      />
      <Stack.Screen
        name={MainStackComponents.performerSearchScreen}
        component={PerformerSearchScreen}
        options={{title: 'Search Performers'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameListScreen}
        component={BoardgameListScreen}
        options={{title: 'Board Games'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameScreen}
        component={BoardgameScreen}
        options={{title: 'Board Game'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameSearchScreen}
        component={BoardgameSearchScreen}
        options={{title: 'Search'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameRecommendScreen}
        component={BoardgameRecommendScreen}
        options={{title: 'Game Guide'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameExpansionsScreen}
        component={BoardgameExpansionsScreen}
        options={{title: 'Expansions'}}
      />
      <Stack.Screen
        name={MainStackComponents.boardgameCreateLfgScreen}
        component={BoardgameCreateLfgScreen}
        options={{title: 'Create LFG'}}
      />
      <Stack.Screen
        name={MainStackComponents.karaokePerformanceListScreen}
        component={KaraokePerformanceListScreen}
        options={{title: 'Karaoke'}}
      />
      <Stack.Screen
        name={MainStackComponents.karaokeSearchScreen}
        component={KaraokeSearchScreen}
        options={{title: 'Search Library'}}
      />
      <Stack.Screen
        name={MainStackComponents.karaokeFavoritesListScreen}
        component={KaraokeFavoritesListScreen}
        options={{title: 'Favorites'}}
      />
      <Stack.Screen
        name={MainStackComponents.karaokeLogPerformanceScreen}
        component={KaraokeLogPerformanceScreen}
        options={{title: 'Log Performance'}}
      />
      <Stack.Screen
        name={MainStackComponents.huntListScreen}
        component={HuntListScreen}
        options={{title: 'Puzzle Hunts'}}
      />
    </>,
    ownRoot,
    'main',
  );
};
