import {withUserReaction} from '#src/Libraries/Reactions/ReactionCacheReduction';
import type {ReactionData, UserHeader} from '#src/Structs/ControllerStructs';

const me: UserHeader = {userID: 'me', username: 'sam'};
const other: UserHeader = {userID: 'other', username: 'heidi'};

const usersOf = (reactions: ReactionData[], emoji: string) =>
  reactions.find(group => group.reaction === emoji)?.users.map(user => user.userID);

describe('withUserReaction', () => {
  it('adds a new reaction as a group after the existing ones, as Swiftarr orders chips', () => {
    const start: ReactionData[] = [{reaction: '👍', users: [other]}];
    expect(withUserReaction(start, me, ':arr:', true)).toEqual([...start, {reaction: ':arr:', users: [me]}]);
  });

  it('joins an existing group after the users already in it', () => {
    const result = withUserReaction([{reaction: '🎉', users: [other]}], me, '🎉', true);
    expect(usersOf(result, '🎉')).toEqual(['other', 'me']);
  });

  it('removes only the user, and drops a group that empties', () => {
    const start: ReactionData[] = [
      {reaction: '👍', users: [me, other]},
      {reaction: '🎉', users: [me]},
    ];
    const withoutThumbs = withUserReaction(start, me, '👍', false);
    expect(usersOf(withoutThumbs, '👍')).toEqual(['other']);
    expect(withUserReaction(start, me, '🎉', false).map(group => group.reaction)).toEqual(['👍']);
  });

  it('compares reactions by their exact string', () => {
    // A heart with and without its variation selector are different reactions on the server.
    const start: ReactionData[] = [{reaction: '❤️', users: [me]}];
    expect(withUserReaction(start, me, '❤', false)).toBe(start);
  });

  it('returns the same array when nothing changes, so a repeat is a no-op', () => {
    const start: ReactionData[] = [{reaction: '👍', users: [me]}];
    expect(withUserReaction(start, me, '👍', true)).toBe(start);
    expect(withUserReaction(start, me, '🎉', false)).toBe(start);
  });

  it('is undone by the same call with active inverted', () => {
    const start: ReactionData[] = [{reaction: '👍', users: [other]}];
    const added = withUserReaction(start, me, '👍', true);
    expect(withUserReaction(added, me, '👍', false)).toEqual(start);
  });

  it('does not mutate its input', () => {
    const start: ReactionData[] = [{reaction: '👍', users: [other]}];
    withUserReaction(start, me, '👍', true);
    withUserReaction(start, other, '👍', false);
    expect(start).toEqual([{reaction: '👍', users: [other]}]);
  });
});
