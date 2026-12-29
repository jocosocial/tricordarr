import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';

/**
 * Whether the user may create a performer profile of their own without attaching it to an event. Swiftarr checks the same
 * on `/performer/self`. Making one through an event is `useCanSetOrganizer`.
 */
export const useCanManageOwnPerformer = (): boolean => {
  const {hasPerformerSelfEditor} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();
  return hasPerformerSelfEditor || hasTwitarrTeam;
};
