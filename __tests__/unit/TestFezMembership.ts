import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {
  canViewWithoutMembership,
  getFezMembershipChoice,
  getParticipantRemoval,
  isUserInFez,
} from '#src/Libraries/FezMembership';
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

const user = (userID: string) => ({userID, username: userID});

const makeChoiceFez = (
  overrides: Partial<FezData> = {},
  participants: string[] = [],
  waiting: string[] = [],
): FezData =>
  ({
    fezType: FezType.gaming,
    visibility: FezVisibility.public,
    owner: user('owner'),
    maxParticipants: 0,
    participantCount: participants.length + waiting.length,
    members: {participants: participants.map(user), waitingList: waiting.map(user)},
    ...overrides,
  }) as unknown as FezData;

const privateEvent = (visibility: FezVisibility, participants: string[] = []) =>
  makeChoiceFez({fezType: FezType.privateEvent, visibility}, participants);

describe('getFezMembershipChoice', () => {
  it('offers nothing to the owner, to pre-registration or without a user', () => {
    expect(getFezMembershipChoice(makeChoiceFez(), 'owner', false)).toBeUndefined();
    expect(getFezMembershipChoice(makeChoiceFez(), 'me', true)).toBeUndefined();
    expect(getFezMembershipChoice(makeChoiceFez(), undefined, false)).toBeUndefined();
  });

  it('offers to leave an LFG or its waitlist', () => {
    expect(getFezMembershipChoice(makeChoiceFez({}, ['me']), 'me', false)).toBe('leave');
    expect(getFezMembershipChoice(makeChoiceFez({}, ['a'], ['me']), 'me', false)).toBe('leaveWaitlist');
  });

  it('knows an LFG is full without its members, which non-members never get', () => {
    const fez = makeChoiceFez({maxParticipants: 2, participantCount: 2, members: undefined});
    expect(getFezMembershipChoice(fez, 'me', false)).toBe('joinWaitlist');
    expect(getFezMembershipChoice(makeChoiceFez({members: undefined}), 'me', false)).toBe('join');
  });

  it('still offers to join a cancelled LFG', () => {
    expect(getFezMembershipChoice(makeChoiceFez({cancelled: true}), 'me', false)).toBe('join');
  });

  it('offers to join a private event only while it is unlisted', () => {
    expect(getFezMembershipChoice(privateEvent(FezVisibility.unlisted), 'me', false)).toBe('join');
    expect(getFezMembershipChoice(privateEvent(FezVisibility.private), 'me', false)).toBeUndefined();
    expect(getFezMembershipChoice(privateEvent(FezVisibility.private, ['me']), 'me', false)).toBe('leave');
  });

  it('offers nothing for a personal event or seamail', () => {
    for (const fezType of [FezType.personalEvent, FezType.open, FezType.closed]) {
      expect(getFezMembershipChoice(makeChoiceFez({fezType}), 'me', false)).toBeUndefined();
    }
  });
});

describe('canViewWithoutMembership', () => {
  it('covers LFGs and unlisted private events only', () => {
    expect(canViewWithoutMembership(makeChoiceFez())).toBe(true);
    expect(canViewWithoutMembership(privateEvent(FezVisibility.unlisted))).toBe(true);
    expect(canViewWithoutMembership(privateEvent(FezVisibility.private))).toBe(false);
    expect(canViewWithoutMembership(makeChoiceFez({fezType: FezType.open, visibility: FezVisibility.unlisted}))).toBe(
      false,
    );
  });
});
