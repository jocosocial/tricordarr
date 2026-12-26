import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {KaraokeSongLibraryView} from '#src/Components/Lists/Karaoke/KaraokeSongLibraryView';
import {AppView} from '#src/Components/Views/AppView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.karaokeFavoritesListScreen>;

/**
 * Favorites are inherently per-user, so this stays behind LoggedInScreen even though the rest
 * of Karaoke is viewable while logged out.
 */
export const KaraokeFavoritesListScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.karaokeHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke/favorites'}>
          <KaraokeFavoritesListScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/** The viewer's favorite songs, as its own page. On the two column page they are a filter of the library instead. */
const KaraokeFavoritesListScreenInner = (_props: Props) => {
  return (
    <AppView>
      <KaraokeSongLibraryView favorite={true} title={'Favorites'} />
    </AppView>
  );
};
