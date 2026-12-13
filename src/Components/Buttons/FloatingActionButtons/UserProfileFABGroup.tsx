import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {AppIcons} from '#src/Enums/Icons';
import {usePrimeUserHeaders} from '#src/Hooks/User/usePrimeUserHeaders';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileFABGroupProps {
  profile: ProfilePublicData;
  showLabel?: boolean;
}

export const UserProfileFABGroup = ({profile, showLabel}: UserProfileFABGroupProps) => {
  const commonNavigation = useCommonStack();
  const primeUserHeaders = usePrimeUserHeaders();

  const actions = [
    FabGroupAction({
      icon: AppIcons.seamailCreate,
      label: 'Seamail',
      onPress: () =>
        commonNavigation.push(CommonStackComponents.seamailCreateScreen, {
          initialUserIDs: primeUserHeaders([profile.header]),
        }),
      testID: 'userProfileSeamail-fab',
    }),
    FabGroupAction({
      icon: AppIcons.krakentalkCreate,
      label: 'Call',
      onPress: () =>
        commonNavigation.push(CommonStackComponents.krakenTalkCreateScreen, {
          initialUserID: primeUserHeaders([profile.header]),
        }),
      testID: 'userProfileCall-fab',
    }),
    FabGroupAction({
      icon: AppIcons.eventCreate,
      label: 'Private Event',
      onPress: () =>
        commonNavigation.push(CommonStackComponents.personalEventCreateScreen, {
          initialUserIDs: primeUserHeaders([profile.header]),
        }),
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
