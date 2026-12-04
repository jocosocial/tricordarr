/**
 * Type of action a moderator took. Matches Swiftarr's `ModeratorActionType`.
 * https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Enumerations/ModeratorActionType.swift
 */
export enum ModeratorActionType {
  post = 'post',
  edit = 'edit',
  delete = 'delete',
  move = 'move',
  quarantine = 'quarantine',
  markReviewed = 'markReviewed',
  lock = 'lock',
  unlock = 'unlock',
  pin = 'pin',
  unpin = 'unpin',
  accessLevelUnverified = 'accessLevelUnverified',
  accessLevelBanned = 'accessLevelBanned',
  accessLevelQuarantined = 'accessLevelQuarantined',
  accessLevelVerified = 'accessLevelVerified',
  accessLevelModerator = 'accessLevelModerator',
  accessLevelTwitarrTeam = 'accessLevelTwitarrTeam',
  accessLevelTHO = 'accessLevelTHO',
  tempQuarantine = 'tempQuarantine',
  tempQuarantineCleared = 'tempQuarantineCleared',
}
