import React, {useCallback} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Returns a `getNavButtons` callback that renders the Help header button shared by the simple
 * Community Support screens (hub and log).
 */
export const useCommunitySupportHelpHeaderButtons = () => {
  const openPath = useOpenPath();

  return useCallback(
    () => (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.communitySupportHelp())} />
        </MaterialHeaderButtons>
      </View>
    ),
    [openPath],
  );
};
