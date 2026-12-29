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
