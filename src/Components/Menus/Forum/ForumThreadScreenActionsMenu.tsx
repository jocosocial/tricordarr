import React, {useCallback, useState} from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ForumThreadPinItem} from '#src/Components/Menus/Forum/Items/ForumThreadPinItem';
import {FavoriteMenuItem} from '#src/Components/Menus/Items/FavoriteMenuItem';
import {ModerateMenuItem} from '#src/Components/Menus/Items/ModerateMenuItem';
import {MuteMenuItem} from '#src/Components/Menus/Items/MuteMenuItem';
import {PostAsCommunitySupportMenuItem} from '#src/Components/Menus/Items/PostAsCommunitySupportMenuItem';
import {PostAsModeratorMenuItem} from '#src/Components/Menus/Items/PostAsModeratorMenuItem';
import {PostAsTwitarrTeamMenuItem} from '#src/Components/Menus/Items/PostAsTwitarrTeamMenuItem';
import {ReloadMenuItem} from '#src/Components/Menus/Items/ReloadMenuItem';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getShareLink, ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import type {ForumData} from '#src/Structs/ControllerStructs';

interface ForumThreadActionsMenuProps {
  forumData: ForumData;
  onRefresh: () => void;
}

/**
 * The three-dots menu of a forum thread screen, with the actions for that thread.
 */
export const ForumThreadScreenActionsMenu = ({forumData, onRefresh}: ForumThreadActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {hasModerator, hasTwitarrTeam} = usePrivilege();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const {data: profilePublicData} = useUserProfileQuery();
  const {currentUserID} = useSession();
  const {serverUrl} = useSwiftarrQueryClient();
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const {primeReportPreview} = useModerationCacheReducer();
  const relationMutation = useForumRelationMutation();
  const [refreshing, setRefreshing] = useState(false);

  const handleCreateLfg = useCallback(() => {
    closeMenu();
    const threadLink = getShareLink({
      serverUrl,
      contentType: ShareContentType.forum,
      contentID: forumData.forumID,
    });
    openPath(
      AppPaths.lfgCreate({
        title: forumData.title,
        fezType: FezType.meetup,
        maxCapacity: 0,
        info: `Created from Forum thread (${threadLink})`,
        // I'm deciding against passing initialUserHeaders because adding a bunch of random people
        // to an LFG is a bit surprising and could be annoying. The expected flow is for someone to create
        // the LFG then share the link back to the thread.
      }),
    );
  }, [closeMenu, openPath, forumData.title, forumData.forumID, serverUrl]);

  const handleFavorite = useCallback(() => {
    if (forumData) {
      setRefreshing(true);
      const newValue = !forumData.isFavorite;
      // The mutation hook flips the cache optimistically and rolls back on error.
      relationMutation.mutate(
        {
          forumID: forumData.forumID,
          categoryID: forumData.categoryID,
          relationType: 'favorite',
          action: newValue ? 'create' : 'delete',
        },
        {
          onSettled: () => {
            setRefreshing(false);
            closeMenu();
          },
        },
      );
    }
  }, [forumData, relationMutation, closeMenu]);

  const handleMute = useCallback(() => {
    if (forumData) {
      setRefreshing(true);
      const newValue = !forumData.isMuted;
      relationMutation.mutate(
        {
          forumID: forumData.forumID,
          categoryID: forumData.categoryID,
          relationType: 'mute',
          action: newValue ? 'create' : 'delete',
        },
        {
          onSettled: () => {
            setRefreshing(false);
            closeMenu();
          },
        },
      );
    }
  }, [forumData, relationMutation, closeMenu]);

  const handleHelp = () => {
    closeMenu();
    commonNavigation.push(CommonStackComponents.forumThreadHelpScreen);
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <ReloadMenuItem closeMenu={closeMenu} onReload={onRefresh} />
      <Divider bold={true} />
      <FavoriteMenuItem
        onPress={handleFavorite}
        disabled={forumData.isMuted || refreshing}
        isFavorite={forumData.isFavorite}
        refreshing={refreshing}
      />
      {forumData.creator.userID !== currentUserID && (
        <MuteMenuItem
          onPress={handleMute}
          disabled={forumData.isFavorite || refreshing}
          isMuted={forumData.isMuted}
          refreshing={refreshing}
        />
      )}
      <Menu.Item dense={false} title={'Create LFG'} leadingIcon={AppIcons.lfgCreate} onPress={handleCreateLfg} />
      {forumData.creator.userID === currentUserID && (
        <>
          <Menu.Item
            dense={false}
            title={'Edit'}
            leadingIcon={AppIcons.edit}
            onPress={() => {
              closeMenu();
              openPath(AppPaths.forumThreadEdit(forumData.forumID));
            }}
          />
        </>
      )}
      {forumData?.creator.username !== profilePublicData?.header.username && (
        <>
          <Menu.Item
            dense={false}
            leadingIcon={AppIcons.report}
            title={'Report'}
            onPress={() => {
              closeMenu();
              primeReportPreview(ReportContentType.forum, forumData.forumID, {kind: 'forum', data: forumData});
              commonNavigation.push(CommonStackComponents.reportScreen, {
                contentType: ReportContentType.forum,
                contentID: forumData.forumID,
              });
            }}
          />
        </>
      )}
      <PrivilegedMenuGroup>
        {hasTwitarrTeam && <PostAsTwitarrTeamMenuItem closeMenu={closeMenu} />}
        {canAccessCommunitySupport && <PostAsCommunitySupportMenuItem closeMenu={closeMenu} />}
        {hasModerator && <PostAsModeratorMenuItem closeMenu={closeMenu} />}
        {hasModerator && <ModerateMenuItem closeMenu={closeMenu} resourceID={forumData.forumID} resource={'forum'} />}
        {hasModerator && (
          <ForumThreadPinItem
            isPinned={forumData.isPinned}
            refreshing={refreshing}
            categoryID={forumData.categoryID}
            forumID={forumData.forumID}
            closeMenu={closeMenu}
            setRefreshing={setRefreshing}
          />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.forum} contentID={forumData.forumID} closeMenu={closeMenu} />
      <Menu.Item
        dense={false}
        title={'Settings'}
        leadingIcon={AppIcons.settings}
        onPress={() => {
          closeMenu();
          commonNavigation.push(CommonStackComponents.forumSettingsScreen);
        }}
      />
      <Menu.Item onPress={handleHelp} title={'Help'} leadingIcon={AppIcons.help} />
    </AppMenu>
  );
};
