import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {EventSearchBar} from '#src/Components/Search/EventSearchBar';
import {AppView} from '#src/Components/Views/AppView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useScheduleStackNavigation} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';

export const EventSearchScreen = () => {
  return (
    <DisabledFeatureScreen feature={SwiftarrFeature.schedule} urlPath={'/events'}>
      <EventSearchScreenInner />
    </DisabledFeatureScreen>
  );
};

const EventSearchScreenInner = () => {
  const navigation = useScheduleStackNavigation();
  const openPath = useOpenPath();

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.scheduleHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    // Full width: on a tablet the results are a grid that uses all of it. Phones and compact windows are unaffected.
    <AppView contentWidth={'full'}>
      <EventSearchBar />
    </AppView>
  );
};
