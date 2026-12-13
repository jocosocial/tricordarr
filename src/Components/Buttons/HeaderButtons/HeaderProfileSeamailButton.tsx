import React from 'react';
import {Item} from 'react-navigation-header-buttons';

import {AppIcons} from '#src/Enums/Icons';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface HeaderProfileSeamailButtonProps {
  profile: ProfilePublicData;
}

export const HeaderProfileSeamailButton = (props: HeaderProfileSeamailButtonProps) => {
  const commonNavigation = useCommonStack();
  const {primeHeaders} = useUserCacheReducer();
  const seamailCreateHandler = () => {
    primeHeaders([props.profile.header]);
    commonNavigation.push(CommonStackComponents.seamailCreateScreen, {
      initialUserIDs: joinHeaderUserIDs([props.profile.header]),
    });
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
