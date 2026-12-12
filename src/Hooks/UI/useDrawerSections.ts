import {useMemo} from 'react';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {usePrivilegedBadgeCounts} from '#src/Hooks/UI/usePrivilegedBadgeCounts';
import {buildDrawerSections, type DrawerSection} from '#src/Libraries/Drawer/DrawerSections';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

/**
 * The drawer's sections for the current user: the same data and role gating whether the modal drawer (compact) or the
 * expanded rail (medium, expanded) renders it.
 */
export const useDrawerSections = (): DrawerSection[] => {
  const {oobeCompleted} = useOobe();
  const {hasTwitarrTeam, hasModerator, hasVerified} = usePrivilege();
  const {hasShutternaut, hasShutternautManager, hasAccountManager, hasHuntManager, hasPerformerSelfEditor} = useRoles();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const badges = usePrivilegedBadgeCounts();
  const {data: profilePublicData} = useUserProfileQuery({enabled: oobeCompleted});
  const username = profilePublicData?.header.username;

  return useMemo(
    () =>
      buildDrawerSections({
        hasVerified,
        hasTwitarrTeam,
        hasModerator,
        hasShutternaut,
        hasShutternautManager,
        hasAccountManager,
        hasHuntManager,
        hasPerformerSelfEditor,
        canAccessCommunitySupport,
        username,
        communitySupportBadge: badges.communitySupport,
        moderatorBadge: badges.moderator,
        serverAdminBadge: badges.serverAdmin,
      }),
    [
      hasVerified,
      hasTwitarrTeam,
      hasModerator,
      hasShutternaut,
      hasShutternautManager,
      hasAccountManager,
      hasHuntManager,
      hasPerformerSelfEditor,
      canAccessCommunitySupport,
      username,
      badges,
    ],
  );
};
