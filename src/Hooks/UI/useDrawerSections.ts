import {useMemo} from 'react';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useMenuContentBaseUrl} from '#src/Hooks/Server/useMenuContentBaseUrl';
import {useDrawerTabs} from '#src/Hooks/UI/useDrawerTabs';
import {usePrivilegedBadgeCounts} from '#src/Hooks/UI/usePrivilegedBadgeCounts';
import {buildDrawerSections, type DrawerSection} from '#src/Libraries/Drawer/DrawerSections';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

/**
 * The drawer's sections for the current user: the same data and role gating whether the modal drawer or the expanded
 * rail overlay renders it. The Main section (the five tabs) is included wherever no bottom bar shows them.
 */
export const useDrawerSections = (): DrawerSection[] => {
  const {oobeCompleted} = useOobe();
  const {appConfig} = useConfig();
  const {baseUrl: menuContentBaseUrl} = useMenuContentBaseUrl();
  const enableDiningMenus = appConfig.enableExperiments && !!menuContentBaseUrl;
  const {hasTwitarrTeam, hasModerator, hasVerified} = usePrivilege();
  const {hasShutternaut, hasShutternautManager, hasAccountManager, hasHuntManager, hasPerformerSelfEditor} = useRoles();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const badges = usePrivilegedBadgeCounts();
  const {data: profilePublicData} = useUserProfileQuery({enabled: oobeCompleted});
  const username = profilePublicData?.header.username;
  const navChrome = useNavChrome();
  const {tabs, activeDestination} = useDrawerTabs();

  return useMemo(
    () =>
      buildDrawerSections({
        navChrome,
        tabs,
        activeDestination,
        hasVerified,
        hasTwitarrTeam,
        hasModerator,
        hasShutternaut,
        hasShutternautManager,
        hasAccountManager,
        hasHuntManager,
        hasPerformerSelfEditor,
        canAccessCommunitySupport,
        enableDiningMenus,
        username,
        communitySupportBadge: badges.communitySupport,
        moderatorBadge: badges.moderator,
        serverAdminBadge: badges.serverAdmin,
      }),
    [
      navChrome,
      tabs,
      activeDestination,
      hasVerified,
      hasTwitarrTeam,
      hasModerator,
      hasShutternaut,
      hasShutternautManager,
      hasAccountManager,
      hasHuntManager,
      hasPerformerSelfEditor,
      canAccessCommunitySupport,
      enableDiningMenus,
      username,
      badges,
    ],
  );
};
