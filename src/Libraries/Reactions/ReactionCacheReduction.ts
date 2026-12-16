import type {ReactionData, UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Add or remove one user's reaction in a post's reaction groups, as Swiftarr's `react` and `unreact`
 * routes do. Shared by forum and chat posts, whose reactions have the same shape.
 *
 * Adding joins the user to the group for `reaction`, or appends a new group: Swiftarr places a new
 * chip after the existing ones. Removing takes the user out of that group and drops the group when
 * it empties. Reactions are compared by their exact string, as the server stores them. Returns the
 * same array when nothing changes, so a repeat is a no-op.
 */
export const withUserReaction = (
  reactions: ReactionData[],
  user: UserHeader,
  reaction: string,
  active: boolean,
): ReactionData[] => {
  const group = reactions.find(item => item.reaction === reaction);
  const holds = !!group?.users.some(existing => existing.userID === user.userID);
  if (holds === active) {
    return reactions;
  }
  if (active) {
    return group
      ? reactions.map(item => (item === group ? {...item, users: [...item.users, user]} : item))
      : [...reactions, {reaction, users: [user]}];
  }
  return reactions
    .map(item =>
      item === group ? {...item, users: item.users.filter(existing => existing.userID !== user.userID)} : item,
    )
    .filter(item => item.users.length > 0);
};
