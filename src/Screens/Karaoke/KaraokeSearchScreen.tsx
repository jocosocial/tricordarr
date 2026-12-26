import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {KaraokeSongLibraryView} from '#src/Components/Lists/Karaoke/KaraokeSongLibraryView';
import {AppView} from '#src/Components/Views/AppView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useKaraokeSearchInput} from '#src/Hooks/Karaoke/useKaraokeSearchInput';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.karaokeSearchScreen>;

export const KaraokeSearchScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.karaokeHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke/search'}>
        <KaraokeSearchScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/** The song library with its search box, for a phone or a page too narrow for two columns. */
const KaraokeSearchScreenInner = (_props: Props) => {
  const search = useKaraokeSearchInput();
  return (
    <AppView>
      <KaraokeSongLibraryView favorite={false} search={search} />
    </AppView>
  );
};
