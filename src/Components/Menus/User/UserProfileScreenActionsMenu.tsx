import {useQueryClient} from '@tanstack/react-query';
import * as React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {UserVCardDownloadMenuItem} from '#src/Components/Menus/User/UserVCardDownloadMenuItem';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {UserHeaderHelpers} from '#src/Helpers/Structs/ControllerStructsHelpers';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {alertBlock, alertMute} from '#src/Libraries/Alerts/UserAlerts';
import {pushModerateResource} from '#src/Libraries/ModerationNavigation';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserBlockMutation} from '#src/Queries/Users/UserBlockMutations';
import {useUserMuteMutation} from '#src/Queries/Users/UserMuteMutations';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileActionsMenuProps {
  profile: ProfilePublicData;
  isMuted: boolean;
  isBlocked: boolean;
}

export const UserProfileScreenActionsMenu = ({profile, isMuted, isBlocked}: UserProfileActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const muteMutation = useUserMuteMutation();
  const blockMutation = useUserBlockMutation();
  const {hasTwitarrTeam, hasModerator} = usePrivilege();
  const {hasAccountManager} = useRoles();
  const commonNavigation = useCommonStack();
  const queryClient = useQueryClient();

  const handleModerate = () => {
    closeMenu();
    pushModerateResource(commonNavigation, 'userprofile', profile.header.userID);
  };
  const handleModerateUser = () => {
    closeMenu();
    pushModerateResource(commonNavigation, 'user', profile.header.userID);
  };
  const handleReport = () => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.reportScreen, {
      contentType: ReportContentType.users,
      contentID: profile.header.userID,
      content: {kind: 'user', data: profile.header},
    });
  };
  const handleRegCode = () => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.userRegCodeScreen, {
      userID: profile.header.userID,
    });
  };
  const handleHelp = () => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.userProfilesHelpScreen);
  };

  const invalidateRelations = () => {
    const invalidations = UserHeaderHelpers.getRelationKeys().map(key => {
      return queryClient.invalidateQueries({queryKey: key});
    });
    void Promise.all(invalidations);
  };

  const handleBlock = () => {
    if (isBlocked) {
      blockMutation.mutate(
        {userID: profile.header.userID, action: 'unblock'},
        {
          onSuccess: invalidateRelations,
          onSettled: closeMenu,
        },
      );
      return;
    }
    alertBlock(
      hasModerator,
      () => {
        blockMutation.mutate(
          {userID: profile.header.userID, action: 'block'},
          {
            onSuccess: invalidateRelations,
            onSettled: closeMenu,
          },
        );
      },
      closeMenu,
    );
  };

  const handleMute = () => {
    if (isMuted) {
      muteMutation.mutate(
        {userID: profile.header.userID, action: 'unmute'},
        {
          onSuccess: invalidateRelations,
          onSettled: closeMenu,
        },
      );
      return;
    }
    alertMute(
      hasModerator,
      () => {
        muteMutation.mutate(
          {userID: profile.header.userID, action: 'mute'},
          {
            onSuccess: invalidateRelations,
            onSettled: closeMenu,
          },
        );
      },
      closeMenu,
    );
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <UserVCardDownloadMenuItem header={profile.header} closeMenu={closeMenu} />
      <Divider bold={true} />
      <Menu.Item
        leadingIcon={isBlocked ? AppIcons.unblock : AppIcons.block}
        title={isBlocked ? 'Unblock' : 'Block'}
        onPress={handleBlock}
      />
      <Menu.Item
        leadingIcon={isMuted ? AppIcons.unmute : AppIcons.mute}
        title={isMuted ? 'Unmute' : 'Mute'}
        onPress={handleMute}
      />
      <Menu.Item leadingIcon={AppIcons.report} title={'Report'} onPress={handleReport} />
      <PrivilegedMenuGroup>
        {hasModerator && (
          <Menu.Item leadingIcon={AppIcons.moderator} title={'Moderate Profile'} onPress={handleModerate} />
        )}
        {hasModerator && (
          <Menu.Item leadingIcon={AppIcons.moderator} title={'Moderate User'} onPress={handleModerateUser} />
        )}
        {(hasTwitarrTeam || hasAccountManager) && (
          <Menu.Item leadingIcon={AppIcons.registrationCode} title={'Registration'} onPress={handleRegCode} />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.user} contentID={profile.header.userID} closeMenu={closeMenu} />
      <Menu.Item leadingIcon={AppIcons.help} title={'Help'} onPress={handleHelp} />
    </AppMenu>
  );
};
