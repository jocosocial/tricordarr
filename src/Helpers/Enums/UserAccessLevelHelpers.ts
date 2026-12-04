import {UserAccessLevel} from '#src/Enums/UserAccessLevel';

/**
 * Rank of an access level, used to compare levels. Higher means more access.
 */
function orderFromEnum(val: UserAccessLevel) {
  switch (val) {
    case UserAccessLevel.unverified:
      return 1;
    case UserAccessLevel.banned:
      return 2;
    case UserAccessLevel.quarantined:
      return 3;
    case UserAccessLevel.limited:
      return 4;
    case UserAccessLevel.verified:
      return 5;
    case UserAccessLevel.client:
      return 6;
    case UserAccessLevel.moderator:
      return 7;
    case UserAccessLevel.twitarrteam:
      return 8;
    case UserAccessLevel.tho:
      return 9;
    case UserAccessLevel.admin:
      return 10;
  }
}

/**
 * Returns consumer-friendly case names.
 * Equivalent to Swift's `.visibleName()` property.
 */
const getLabel = (accessLevel?: UserAccessLevel): string => {
  switch (accessLevel) {
    case UserAccessLevel.unverified:
      return 'Unverified';
    case UserAccessLevel.banned:
      return 'Banned';
    case UserAccessLevel.quarantined:
      return 'Quarantined';
    case UserAccessLevel.verified:
      return 'Verified';
    case UserAccessLevel.client:
      return 'Client';
    case UserAccessLevel.moderator:
      return 'Moderator';
    case UserAccessLevel.twitarrteam:
      return 'TwitarrTeam';
    case UserAccessLevel.tho:
      return 'THO';
    case UserAccessLevel.admin:
      return 'Administrator';
    case UserAccessLevel.limited:
      return 'Limited';
    default:
      return accessLevel ?? 'Unknown';
  }
};

/**
 * Returns a user-facing description of what the access level means.
 */
const getDescription = (accessLevel?: UserAccessLevel): string => {
  switch (accessLevel) {
    case UserAccessLevel.unverified:
      return 'Limited access';
    case UserAccessLevel.banned:
      return 'Forbidden';
    case UserAccessLevel.quarantined:
      return 'Under Moderator review';
    case UserAccessLevel.limited:
      return 'Limited features available';
    case UserAccessLevel.verified:
      return 'All features available';
    case UserAccessLevel.client:
      return 'API Client';
    case UserAccessLevel.moderator:
      return 'Thank you for your service';
    case UserAccessLevel.twitarrteam:
      return "'sup nerd";
    case UserAccessLevel.tho:
      return '"Schmincoln Center Stage"';
    case UserAccessLevel.admin:
      return 'With great power comes great responsibility';
    default:
      return 'Unknown access level.';
  }
};

/**
 * Test whether a source UserAccessLevel has access to a target UserAccessLevel.
 */
function hasAccess(source: UserAccessLevel, target: UserAccessLevel): boolean {
  return orderFromEnum(source) >= orderFromEnum(target);
}

/**
 * Convenience function to determine whether a particular UserAccessLevel is considered "privileged".
 * @deprecated this should go away.
 */
function isPrivileged(source: UserAccessLevel): boolean {
  return orderFromEnum(source) > orderFromEnum(UserAccessLevel.verified);
}

/**
 * As far as I know, TypeScript doesn't have an equivalent to the Swift
 * Comparable protocol, nor does it let you add functions to enums.
 */
export const UserAccessLevelHelpers = {
  getLabel,
  getDescription,
  hasAccess,
  isPrivileged,
} as const;
