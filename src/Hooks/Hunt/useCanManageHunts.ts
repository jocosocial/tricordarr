import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';

/**
 * Whether the user may create, edit and delete puzzle hunts. Swiftarr checks the same on its hunt admin endpoints, and
 * anyone else gets a 403.
 */
export const useCanManageHunts = (): boolean => {
  const {hasHuntManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();
  return hasHuntManager || hasTwitarrTeam;
};
