import React, {type PropsWithChildren, useMemo} from 'react';

import {RoleContext} from '#src/Context/Contexts/RoleContext';
import {UserRoleType} from '#src/Enums/UserRoleType';
import {useUserWhoamiQuery} from '#src/Queries/User/UserQueries';

const noRoles: UserRoleType[] = [];

/**
 * This provider manages the current user's roles from the whoami query.
 *
 * The role flags are derived during render rather than copied into state by an effect. An effect
 * would leave the first render after mount with every flag false, and a checkpoint reading them in
 * that window would flash its no-access screen before the effect corrected it.
 */
export const RoleProvider = ({children}: PropsWithChildren) => {
  const {data: whoamiData, refetch: refetchWhoami, isLoading} = useUserWhoamiQuery();
  const roles = whoamiData?.roles ?? noRoles;

  const hasRole = useMemo(() => (role: UserRoleType) => roles.includes(role), [roles]);

  const refetch = useMemo(
    () => async () => {
      await refetchWhoami();
    },
    [refetchWhoami],
  );

  const value = useMemo(
    () => ({
      roles,
      hasKaraokeManager: roles.includes(UserRoleType.karaokemanager),
      hasShutternautManager: roles.includes(UserRoleType.shutternautmanager),
      hasShutternaut: roles.includes(UserRoleType.shutternaut),
      hasKaraokeAmbassador: roles.includes(UserRoleType.karaokeambassador),
      hasPerformerSelfEditor: roles.includes(UserRoleType.performerselfeditor),
      hasAccountManager: roles.includes(UserRoleType.accountmanager),
      hasHuntManager: roles.includes(UserRoleType.huntmanager),
      hasCommunitySupport: roles.includes(UserRoleType.communitysupport),
      hasRole,
      refetch,
      isLoading,
    }),
    [roles, hasRole, refetch, isLoading],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};
