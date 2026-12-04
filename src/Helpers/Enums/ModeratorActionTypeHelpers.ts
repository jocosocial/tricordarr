import {ModeratorActionType} from '#src/Enums/ModeratorActionType';

/**
 * User-facing label for a logged moderator action.
 */
const getLabel = (action?: ModeratorActionType): string => {
  switch (action) {
    case ModeratorActionType.post:
      return 'Post';
    case ModeratorActionType.edit:
      return 'Edit';
    case ModeratorActionType.delete:
      return 'Delete';
    case ModeratorActionType.move:
      return 'Move';
    case ModeratorActionType.quarantine:
      return 'Quarantine';
    case ModeratorActionType.markReviewed:
      return 'Mark Reviewed';
    case ModeratorActionType.lock:
      return 'Lock';
    case ModeratorActionType.unlock:
      return 'Unlock';
    case ModeratorActionType.pin:
      return 'Pin';
    case ModeratorActionType.unpin:
      return 'Unpin';
    case ModeratorActionType.accessLevelUnverified:
      return 'Set Unverified';
    case ModeratorActionType.accessLevelBanned:
      return 'Ban';
    case ModeratorActionType.accessLevelQuarantined:
      return 'Set Quarantined';
    case ModeratorActionType.accessLevelVerified:
      return 'Set Verified';
    case ModeratorActionType.accessLevelModerator:
      return 'Set Moderator';
    case ModeratorActionType.accessLevelTwitarrTeam:
      return 'Set TwitarrTeam';
    case ModeratorActionType.accessLevelTHO:
      return 'Set THO';
    case ModeratorActionType.tempQuarantine:
      return 'Temp Quarantine';
    case ModeratorActionType.tempQuarantineCleared:
      return 'Clear Temp Quarantine';
    case ModeratorActionType.regCodeSearched:
      return 'Search by Reg Code';
    case ModeratorActionType.regCodeViewed:
      return 'View Reg Code';
    case ModeratorActionType.accountUnlocked:
      return 'Unlock Account';
    default:
      return action ?? 'Unknown';
  }
};

/**
 * True when the action is against the account (access level / temp quarantine),
 * not the profile fields. Those log rows still use ReportType.userProfile.
 */
const isAccountAction = (action?: ModeratorActionType): boolean => {
  switch (action) {
    case ModeratorActionType.accessLevelUnverified:
    case ModeratorActionType.accessLevelBanned:
    case ModeratorActionType.accessLevelQuarantined:
    case ModeratorActionType.accessLevelVerified:
    case ModeratorActionType.accessLevelModerator:
    case ModeratorActionType.accessLevelTwitarrTeam:
    case ModeratorActionType.accessLevelTHO:
    case ModeratorActionType.tempQuarantine:
    case ModeratorActionType.tempQuarantineCleared:
      return true;
    default:
      return false;
  }
};

/**
 * Labels and classification of moderator log actions.
 */
export const ModeratorActionTypeHelpers = {
  getLabel,
  isAccountAction,
} as const;
