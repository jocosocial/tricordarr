/**
 * Whether a user may use Community Support: they hold the Community Support role, or they are
 * TwitarrTeam or above (which includes THO and admin). Plain moderators have no access.
 * Mirrors Swiftarr's `UserCacheData.canAccessCommunitySupport`.
 */
export const canAccessCommunitySupport = ({
  hasCommunitySupport,
  hasTwitarrTeam,
}: {
  hasCommunitySupport: boolean;
  hasTwitarrTeam: boolean;
}): boolean => hasCommunitySupport || hasTwitarrTeam;
