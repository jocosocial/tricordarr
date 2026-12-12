import {useMemo} from 'react';

import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {getPrivilegedBadgeCounts, type PrivilegedBadgeCounts} from '#src/Libraries/Drawer/DrawerBadges';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * The counts on the Community Support, Moderator Actions and Server Admin drawer rows, for the rows themselves and
 * the rail hamburger's alert dot. A row the user cannot see counts as zero.
 */
export const usePrivilegedBadgeCounts = (): PrivilegedBadgeCounts => {
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {hasTwitarrTeam, hasModerator} = usePrivilege();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const {data: userNotificationData} = useUserNotificationDataQuery({
    enabled: oobeCompleted && !preRegistrationMode,
  });

  return useMemo(
    () => getPrivilegedBadgeCounts(userNotificationData, {canAccessCommunitySupport, hasModerator, hasTwitarrTeam}),
    [userNotificationData, canAccessCommunitySupport, hasModerator, hasTwitarrTeam],
  );
};
