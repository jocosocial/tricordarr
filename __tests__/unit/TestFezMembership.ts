import {getParticipantRemoval, isUserInFez} from '#src/Libraries/FezMembership';
import type {FezData} from '#src/Structs/ControllerStructs';

const makeFez = (participants: string[], waitingList: string[] = [], hasMembers = true): FezData =>
  ({
    fezID: 'fez',
    members: hasMembers
      ? {
          participants: participants.map(userID => ({userID})),
          waitingList: waitingList.map(userID => ({userID})),
        }
      : undefined,
  }) as unknown as FezData;

describe('isUserInFez', () => {
  it('is true for a participant', () => {
    expect(isUserInFez(makeFez(['me', 'other']), 'me')).toBe(true);
  });

  it('is true for someone on the waiting list', () => {
    expect(isUserInFez(makeFez(['other'], ['me']), 'me')).toBe(true);
  });

  it('is false for a moderator who can see members but has not joined', () => {
    expect(isUserInFez(makeFez(['other']), 'me')).toBe(false);
  });

  it('is false without members data or a user', () => {
    expect(isUserInFez(makeFez([], [], false), 'me')).toBe(false);
    expect(isUserInFez(makeFez(['me']), undefined)).toBe(false);
  });
});

describe('getParticipantRemoval', () => {
  const removal = (userID: string, currentUserID: string, asModerator?: boolean) =>
    getParticipantRemoval({userID, ownerID: 'owner', currentUserID, asModerator});

  it('never takes the owner out, even for the owner or a moderator', () => {
    expect(removal('owner', 'owner')).toBeUndefined();
    expect(removal('owner', 'mod', true)).toBeUndefined();
  });

  it('lets the owner remove others', () => {
    expect(removal('guest', 'owner')).toBe('remove');
  });

  it('lets a participant leave but not remove anyone', () => {
    expect(removal('guest', 'guest')).toBe('leave');
    expect(removal('other', 'guest')).toBeUndefined();
  });

  it('lets a moderator remove anyone else', () => {
    expect(removal('guest', 'mod', true)).toBe('remove');
  });
});
