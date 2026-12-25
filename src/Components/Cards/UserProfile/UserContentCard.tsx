import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserContentCardProps {
  user: ProfilePublicData;
}

/**
 * This used to have a button to your owned LFGs. But doing that with the common screens pattern
 * got super complicated and not worth it. Maybe some day.
 * The links stay visible but disabled in pre-registration mode, where the screens aren't available.
 */
export const UserContentCard = ({user}: UserContentCardProps) => {
  const openUserContent = useOpenUserContent();
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();

  return (
    <RowGroup title={`Content by @${user.header.username}`}>
      <NavigationListItem
        title={'Forums'}
        icon={AppIcons.forum}
        disabled={preRegistrationMode}
        onPress={() => openUserContent('forumThreads', user.header)}
      />
      <NavigationListItem
        title={'Photostream'}
        icon={AppIcons.photostream}
        disabled={preRegistrationMode}
        onPress={() => openUserContent('photostream', user.header)}
      />
      {hasModerator && (
        <NavigationListItem
          title={'Forum Posts'}
          icon={AppIcons.moderator}
          disabled={preRegistrationMode}
          onPress={() => openUserContent('forumPosts', user.header)}
        />
      )}
    </RowGroup>
  );
};
