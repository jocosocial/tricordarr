import {replaceTriggerValues} from 'react-native-controlled-mentions';

import type {UserHeader} from '#src/Structs/ControllerStructs';

/** The username Swiftarr puts in a participant list in place of a user you have blocked. */
const BLOCKED_PLACEHOLDER_USERNAME = 'BlockedUser';

/** The most suggestions drawn at once. A large chat is narrowed by typing more of a name. */
export const MENTION_SUGGESTION_LIMIT = 50;

interface ChatMentionSelf {
  currentUserID?: string | null;
  /** The privileged account being acted as, if any. */
  asPrivilegedUser?: string;
}

/**
 * The accounts that can be @mentioned in a chat: everyone in it, once each, other than the account doing the
 * posting and the placeholder for blocked users.
 */
export const getChatMentionCandidates = (
  users: UserHeader[],
  {currentUserID, asPrivilegedUser}: ChatMentionSelf,
): UserHeader[] => {
  const seen = new Set<string>();
  return users.filter(user => {
    const isSelf = asPrivilegedUser ? user.username === asPrivilegedUser : user.userID === currentUserID;
    if (isSelf || user.username === BLOCKED_PLACEHOLDER_USERNAME || seen.has(user.userID)) {
      return false;
    }
    seen.add(user.userID);
    return true;
  });
};

/**
 * The candidates matching what has been typed after '@', by username or display name. Best first: favorites,
 * then usernames starting with the keyword, then alphabetically.
 */
export const filterMentionCandidates = (
  candidates: UserHeader[],
  keyword: string,
  favorites: UserHeader[] = [],
): UserHeader[] => {
  // A space straight after '@' is ordinary text, not the start of a name.
  if (keyword.startsWith(' ')) {
    return [];
  }
  const query = keyword.toLowerCase();
  const favoriteIDs = new Set(favorites.map(favorite => favorite.userID));
  const rank = (user: UserHeader) =>
    (favoriteIDs.has(user.userID) ? 0 : 2) + (user.username.toLowerCase().startsWith(query) ? 0 : 1);
  return candidates
    .filter(user => user.username.toLowerCase().includes(query) || !!user.displayName?.toLowerCase().includes(query))
    .sort((a, b) => rank(a) - rank(b) || a.username.localeCompare(b.username))
    .slice(0, MENTION_SUGGESTION_LIMIT);
};

/**
 * The text as it is posted: the composer's mention markup becomes a plain '@username'.
 */
export const getMentionPlainText = (value: string): string => replaceTriggerValues(value, ({name}) => `@${name}`);
