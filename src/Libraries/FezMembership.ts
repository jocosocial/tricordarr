import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import type {FezData} from '#src/Structs/ControllerStructs';

/**
 * True if the user is actually a participant or on the waiting list of the fez. `fez.members` alone
 * is not enough: Swiftarr also populates it for moderators on LFGs they have not joined.
 */
export const isUserInFez = (fez: FezData, userID?: string | null): boolean => {
  if (!fez.members || !userID) {
    return false;
  }
  return (
    fez.members.participants.some(p => p.userID === userID) || fez.members.waitingList.some(p => p.userID === userID)
  );
};

interface ParticipantRemovalOptions {
  userID: string;
  ownerID: string;
  currentUserID?: string | null;
  /** The viewer is a moderator acting on a group they don't own. */
  asModerator?: boolean;
}

/**
 * What the viewer may do to take a person out of a group. The owner always stays. Leaving is separate from removing
 * because the server only lets the owner or a moderator remove people, even for the viewer's own membership.
 */
export const getParticipantRemoval = ({
  userID,
  ownerID,
  currentUserID,
  asModerator = false,
}: ParticipantRemovalOptions): 'leave' | 'remove' | undefined => {
  if (userID === ownerID) {
    return undefined;
  }
  if (asModerator || currentUserID === ownerID) {
    return 'remove';
  }
  return userID === currentUserID ? 'leave' : undefined;
};

/**
 * True if Swiftarr still shows this to someone who isn't in it, so it stays open to them after they leave: any LFG, and
 * a private event while it is unlisted.
 */
export const canViewWithoutMembership = (fez: FezData): boolean =>
  FezTypeHelpers.isLFGType(fez.fezType) ||
  (fez.fezType === FezType.privateEvent && fez.visibility === FezVisibility.unlisted);

/** What the current user can do about their own membership of an LFG or private event. */
export type FezMembershipChoice = 'join' | 'joinWaitlist' | 'leave' | 'leaveWaitlist';

/**
 * The membership change to offer the user, or undefined for none. It must only offer what Swiftarr accepts: owners
 * can't leave, a private event takes self-joins only while unlisted, and pre-registration has no membership at all.
 * A cancelled LFG or event still takes joins.
 *
 * Swiftarr sends `members` only to members and moderators, so whether it is full comes from `participantCount`.
 */
export const getFezMembershipChoice = (
  fez: FezData,
  currentUserID: string | undefined,
  preRegistrationMode: boolean,
): FezMembershipChoice | undefined => {
  const isLfg = FezTypeHelpers.isLFGType(fez.fezType);
  if (!currentUserID || preRegistrationMode || fez.owner.userID === currentUserID) {
    return;
  }
  if (!isLfg && fez.fezType !== FezType.privateEvent) {
    return;
  }
  if (fez.members?.waitingList.some(u => u.userID === currentUserID)) {
    return 'leaveWaitlist';
  }
  if (fez.members?.participants.some(u => u.userID === currentUserID)) {
    return 'leave';
  }
  if (!isLfg && fez.visibility !== FezVisibility.unlisted) {
    return;
  }
  const isFull = fez.maxParticipants !== 0 && fez.participantCount >= fez.maxParticipants;
  return isFull ? 'joinWaitlist' : 'join';
};
