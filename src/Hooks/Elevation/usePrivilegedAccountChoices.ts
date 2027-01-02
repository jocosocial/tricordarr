import {useMemo} from 'react';

import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {accountName} from '#src/Libraries/Account';
import {buildAccountChoices, type PrivilegedUsername} from '#src/Libraries/Account/PostAsAccounts';

/** The accounts the user can elevate to, after their own. Empty for a user who has none. */
export const usePrivilegedAccountChoices = () => {
  const {currentAccount} = useSession();
  const {hasModerator, hasTwitarrTeam} = usePrivilege();
  const hasCommunitySupport = useCommunitySupportAccess();

  return useMemo(() => {
    if (!currentAccount) {
      return [];
    }
    const privileged: PrivilegedUsername[] = [];
    if (hasModerator) {
      privileged.push(PrivilegedUserAccounts.moderator);
    }
    if (hasTwitarrTeam) {
      privileged.push(PrivilegedUserAccounts.TwitarrTeam);
    }
    if (hasCommunitySupport) {
      privileged.push(PrivilegedUserAccounts.CommunitySupport);
    }
    return buildAccountChoices(accountName(currentAccount), privileged);
  }, [currentAccount, hasCommunitySupport, hasModerator, hasTwitarrTeam]);
};
