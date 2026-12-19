import React from 'react';
import {Item} from 'react-navigation-header-buttons';

import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface HeaderProfileSeamailButtonProps {
  profile: ProfilePublicData;
}

export const HeaderProfileSeamailButton = (props: HeaderProfileSeamailButtonProps) => {
  const openPath = useOpenPath();
  const {primeHeaders} = useUserCacheReducer();
  const seamailCreateHandler = () => {
    primeHeaders([props.profile.header]);
    openPath(AppPaths.seamailCreate({initialUserIDs: joinHeaderUserIDs([props.profile.header])}));
  };
  return (
    <Item
      title={'Create Seamail'}
      iconName={AppIcons.seamailCreate}
      onPress={seamailCreateHandler}
      testID={'headerSeamail-headerButton'}
    />
  );
};
