import type {UserNotificationData} from '#src/Structs/ControllerStructs';

/** Counts on the privileged drawer rows. Zero means no badge. */
export interface PrivilegedBadgeCounts {
  communitySupport: number;
  moderator: number;
  serverAdmin: number;
}

/** Which privileged rows the user can see. A row they cannot see contributes no count. */
export interface PrivilegedBadgeAccess {
  canAccessCommunitySupport: boolean;
  hasModerator: boolean;
  hasTwitarrTeam: boolean;
}

/**
 * The counts behind the Community Support, Moderator Actions and Server Admin drawer rows. A row the user cannot
 * see counts as zero, so the rail's alert dot never fires for something they cannot open.
 */
export const getPrivilegedBadgeCounts = (
  data: UserNotificationData | undefined,
  access: PrivilegedBadgeAccess,
): PrivilegedBadgeCounts => {
  const communitySupportData = data?.communitySupportData;
  const moderatorData = data?.moderatorData;
  return {
    communitySupport:
      access.canAccessCommunitySupport && communitySupportData
        ? communitySupportData.openReportCount +
          communitySupportData.newForumMentionCount +
          communitySupportData.newSeamailMessageCount
        : 0,
    moderator:
      access.hasModerator && moderatorData
        ? moderatorData.openReportCount +
          moderatorData.newModeratorForumMentionCount +
          moderatorData.newModeratorSeamailMessageCount
        : 0,
    serverAdmin: access.hasTwitarrTeam && moderatorData ? moderatorData.newTTForumMentionCount : 0,
  };
};

/**
 * Whether the rail's hamburger shows its empty alert dot (no number): any privileged badge is non-zero. The rows
 * keep their counts in the expanded rail (Layout.md 7.2, question 7).
 */
export const shouldShowRailAlertDot = (counts: PrivilegedBadgeCounts): boolean =>
  counts.communitySupport > 0 || counts.moderator > 0 || counts.serverAdmin > 0;
