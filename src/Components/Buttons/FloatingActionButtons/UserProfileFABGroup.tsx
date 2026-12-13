import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {AppIcons} from '#src/Enums/Icons';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileFABGroupProps {
  profile: ProfilePublicData;
  showLabel?: boolean;
}

export const UserProfileFABGroup = ({profile, showLabel}: UserProfileFABGroupProps) => {
  const commonNavigation = useCommonStack();
  const {primeHeaders} = useUserCacheReducer();

  const actions = [
    FabGroupAction({
      icon: AppIcons.seamailCreate,
      label: 'Seamail',
      onPress: () => {
        primeHeaders([profile.header]);
        commonNavigation.push(CommonStackComponents.seamailCreateScreen, {
          initialUserIDs: joinHeaderUserIDs([profile.header]),
        });
      },
      testID: 'userProfileSeamail-fab',
    }),
    FabGroupAction({
      icon: AppIcons.krakentalkCreate,
      label: 'Call',
      onPress: () => {
        primeHeaders([profile.header]);
        commonNavigation.push(CommonStackComponents.krakenTalkCreateScreen, {
          initialUserID: profile.header.userID,
        });
      },
      testID: 'userProfileCall-fab',
    }),
    FabGroupAction({
      icon: AppIcons.eventCreate,
      label: 'Private Event',
      onPress: () => {
        primeHeaders([profile.header]);
        commonNavigation.push(CommonStackComponents.personalEventCreateScreen, {
          initialUserIDs: joinHeaderUserIDs([profile.header]),
        });
      },
      testID: 'userProfileEvent-fab',
    }),
    FabGroupAction({
      icon: AppIcons.privateNoteEdit,
      label: 'Private Note',
      onPress: () =>
        commonNavigation.push(CommonStackComponents.userPrivateNoteScreen, {
          userID: profile.header.userID,
        }),
      testID: 'userProfileNote-fab',
    }),
  ];

  return (
    <BaseFABGroup
      actions={actions}
      openLabel={'Chat'}
      icon={AppIcons.new}
      showLabel={showLabel}
      testID={'userProfile-fab'}
    />
  );
};
