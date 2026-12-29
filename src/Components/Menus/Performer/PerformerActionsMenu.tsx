import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCanSetOrganizer} from '#src/Hooks/Events/useCanSetOrganizer';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDeleteProfile} from '#src/Libraries/Alerts/PerformerAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerDeleteMutation} from '#src/Queries/Performer/PerformerMutations';
import type {PerformerData} from '#src/Structs/ControllerStructs';

interface PerformerActionsMenuProps {
  performerData?: PerformerData;
  performerID: string;
}

/** Three-dot menu of a performer's page. Delete is only for the user's own profile. TwitarrTeam deletes others from Edit. */
export const PerformerActionsMenu = ({performerData, performerID}: PerformerActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {hasTwitarrTeam, hasModerator} = usePrivilege();
  const openPath = useOpenPath();
  const navigation = useCommonStack();
  const {currentUserID} = useSession();
  const {setSnackbarPayload} = useSnackbar();
  const canSetOrganizer = useCanSetOrganizer();
  const deleteMutation = usePerformerDeleteMutation();

  // TypeScript + JSX = silly
  const creatorID = performerData?.user?.userID;
  // Who Swiftarr lets delete their own profile.
  const canDelete = !!creatorID && creatorID === currentUserID && (canSetOrganizer || hasModerator);

  /**
   * Deletes the profile and leaves its page. Awaited rather than given callbacks, because this menu can be gone by the
   * time the request settles: the user's own page swaps its header as soon as the cache changes.
   */
  const deleteProfile = async (performer: PerformerData) => {
    try {
      await deleteMutation.mutateAsync({performer});
      setSnackbarPayload({message: 'Performer profile deleted.', messageType: 'success'});
      navigation.goBack();
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
    } finally {
      closeMenu();
    }
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      {performerData && canDelete && (
        <Menu.Item
          title={'Delete'}
          leadingIcon={AppIcons.delete}
          disabled={deleteMutation.isPending}
          onPress={() =>
            alertDeleteProfile(() => {
              void deleteProfile(performerData);
            }, closeMenu)
          }
        />
      )}
      <PrivilegedMenuGroup leadingDivider={canDelete}>
        {hasModerator && creatorID && (
          <Menu.Item
            title={'View Creator Profile'}
            leadingIcon={AppIcons.moderator}
            onPress={() => {
              openPath(AppPaths.userProfile(creatorID));
              closeMenu();
            }}
          />
        )}
        {hasTwitarrTeam && (
          <Menu.Item
            title={'Edit Performer'}
            leadingIcon={AppIcons.twitarrteam}
            onPress={() => {
              openPath(AppPaths.adminPerformerEdit(performerID));
              closeMenu();
            }}
          />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.performer} contentID={performerID} closeMenu={closeMenu} />
      <Menu.Item
        title={'Help'}
        leadingIcon={AppIcons.help}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.performerHelp());
        }}
      />
    </AppMenu>
  );
};
