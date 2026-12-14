import React, {useCallback, useState} from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {FavoriteMenuItem} from '#src/Components/Menus/Items/FavoriteMenuItem';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useFezAlert} from '#src/Hooks/Fez/useFezAlert';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {pushModerateResource} from '#src/Libraries/ModerationNavigation';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezFavoriteMutation} from '#src/Queries/Fez/FezFavoriteMutations';
import type {FezData} from '#src/Structs/ControllerStructs';

/**
 * The three-dots menu of an LFG screen, with the actions for that LFG.
 */
export const LfgScreenActionsMenu = ({fezData}: {fezData: FezData}) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const openPath = useOpenPath();
  const commonNavigation = useCommonStack();
  const {primeReportPreview} = useModerationCacheReducer();
  const {hasModerator} = usePrivilege();
  const {currentUserID} = useSession();
  const {confirmCancel} = useFezAlert(fezData);
  const favoriteMutation = useFezFavoriteMutation();
  const [favoriteRefreshing, setFavoriteRefreshing] = useState(false);
  const {preRegistrationMode} = usePreRegistration();

  const isMember = !!fezData.members;
  const isFavorite = !!fezData.members?.isFavorite;
  const isMuted = !!fezData.members?.isMuted;

  /**
   * Toggle the favorite flag on this LFG. The mutation hook flips the cache before the request so
   * the star is already correct by the time the spinner clears, and rolls back on failure. Swiftarr rejects favoriting a muted chat, hence the disabled state below.
   */
  const handleFavorite = useCallback(() => {
    setFavoriteRefreshing(true);
    const newValue = !isFavorite;
    favoriteMutation.mutate(
      {
        fezID: fezData.fezID,
        action: newValue ? 'favorite' : 'unfavorite',
      },
      {
        onSettled: () => {
          setFavoriteRefreshing(false);
          closeMenu();
        },
      },
    );
  }, [isFavorite, fezData.fezID, favoriteMutation, closeMenu]);

  const menuAnchor = <Item title={'LFG Menu'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <Menu.Item
        title={'Overlapping'}
        leadingIcon={AppIcons.calendarMultiple}
        onPress={() => {
          closeMenu();
          commonNavigation.push(CommonStackComponents.scheduleOverlapScreen, {fezID: fezData.fezID});
        }}
      />
      <Divider bold={true} />
      {/* Favoriting and reporting aren't available to pre-registration users. */}
      {isMember && !preRegistrationMode && (
        <FavoriteMenuItem
          onPress={handleFavorite}
          isFavorite={isFavorite}
          refreshing={favoriteRefreshing}
          disabled={isMuted || favoriteRefreshing}
        />
      )}
      {fezData.owner.userID === currentUserID && (
        <Menu.Item
          leadingIcon={AppIcons.cancel}
          title={'Cancel'}
          onPress={() => {
            closeMenu();
            confirmCancel();
          }}
          disabled={fezData.cancelled}
        />
      )}
      {!preRegistrationMode && (
        <Menu.Item
          leadingIcon={AppIcons.report}
          title={'Report'}
          onPress={() => {
            closeMenu();
            primeReportPreview(ReportContentType.fez, fezData.fezID, {kind: 'fez', data: fezData});
            commonNavigation.push(CommonStackComponents.reportScreen, {
              contentType: ReportContentType.fez,
              contentID: fezData.fezID,
            });
          }}
        />
      )}
      <PrivilegedMenuGroup>
        {hasModerator && (
          <Menu.Item
            leadingIcon={AppIcons.moderator}
            title={'Moderate'}
            onPress={() => {
              pushModerateResource(commonNavigation, 'lfg', fezData.fezID);
              closeMenu();
            }}
          />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.lfg} contentID={fezData.fezID} closeMenu={closeMenu} />
      <Menu.Item
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => {
          openPath(AppPaths.lfgHelp());
          closeMenu();
        }}
      />
    </AppMenu>
  );
};
