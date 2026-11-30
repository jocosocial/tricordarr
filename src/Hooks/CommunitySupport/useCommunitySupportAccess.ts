import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {canAccessCommunitySupport} from '#src/Libraries/CommunitySupport/CommunitySupportAccess';

/**
 * Whether the current user may use Community Support: they hold the Community Support role, or
 * they are TwitarrTeam or above (which includes THO and admin). Plain moderators have no access.
 * Mirrors Swiftarr's `UserCacheData.canAccessCommunitySupport`; every client gate should use this.
 */
export const useCommunitySupportAccess = (): boolean => {
  const {hasCommunitySupport} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();
  return canAccessCommunitySupport({hasCommunitySupport, hasTwitarrTeam});
};
