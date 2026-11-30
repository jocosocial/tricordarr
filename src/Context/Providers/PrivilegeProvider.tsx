import React, {PropsWithChildren, useMemo} from 'react';

import {PrivilegeContext, PrivilegeContextType} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';

// Maybe these should come from SwiftarrClientConfig some day?
const privilegedUsernames = ['admin', 'twitarrteam', 'tho', 'moderator', 'communitysupport'];

/**
 * This provider determines what privileges the current user has based on their access level.
 *
 * The flags are derived during render rather than copied into state by an effect. An effect would
 * leave the first render after mount with every flag false, and a checkpoint reading them in that
 * window would flash its no-access screen before the effect corrected it.
 */
export const PrivilegeProvider = ({children}: PropsWithChildren) => {
  const {currentAccount, isLoggedIn} = useSession();
  // Refreshed from whoami, so a promotion or demotion shows up without logging in again.
  const accessLevel = (isLoggedIn && currentAccount?.accessLevel) || UserAccessLevel.unverified;

  const value = useMemo<PrivilegeContextType>(() => {
    const hasTwitarrTeam = UserAccessLevel.hasAccess(accessLevel, UserAccessLevel.twitarrteam);
    const hasModerator = UserAccessLevel.hasAccess(accessLevel, UserAccessLevel.moderator);
    const hasTHO = UserAccessLevel.hasAccess(accessLevel, UserAccessLevel.tho);
    const hasVerified = UserAccessLevel.hasAccess(accessLevel, UserAccessLevel.verified);
    const hasAdmin = UserAccessLevel.hasAccess(accessLevel, UserAccessLevel.admin);
    return {
      hasModerator,
      hasTHO,
      hasTwitarrTeam,
      hasVerified,
      hasAdmin,
      privilegedUsernames,
      hasAnyPrivilege: hasModerator || hasTwitarrTeam || hasTHO || hasAdmin,
    };
  }, [accessLevel]);

  return <PrivilegeContext.Provider value={value}>{children}</PrivilegeContext.Provider>;
};
