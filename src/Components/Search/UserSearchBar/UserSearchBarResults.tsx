import React from 'react';

import {UserDirectoryListItem} from '#src/Components/Lists/Items/User/UserDirectoryListItem';
import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useUserHeader} from '#src/Context/Contexts/UserHeaderContext';
import {useUserBlocksQuery} from '#src/Queries/Users/UserBlockQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {useUserMutesQuery} from '#src/Queries/Users/UserMuteQueries';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * Props for the UserSearchBarResults component
 */
interface UserSearchBarResultsProps {
  data?: UserHeader[];
  excludeHeaders: UserHeader[];
  handlePress: (user: UserHeader) => void;
  excludeSelf?: boolean;
  /** Lets the results be swiped. See `UserSearchBarProps`. */
  swipeable?: boolean;
}

/**
 * Returns true when the given user should not be selectable in the results list.
 * A user is excluded when:
 * - excludeSelf is true and the user is the current session's user (uses session userID, not profile query), or
 * - the user appears in the excludeHeaders list (e.g. already-selected participants).
 * Excluded users are shown but disabled so the list stays predictable.
 */
function isExcluded(
  user: UserHeader,
  excludeSelf: boolean,
  currentUserID: string | null,
  excludeHeaders: UserHeader[],
): boolean {
  if (excludeSelf && currentUserID != null && user.userID === currentUserID) {
    return true;
  }
  return excludeHeaders.some(excluded => excluded.userID === user.userID);
}

/**
 * Shared results component for displaying user search results
 */
export const UserSearchBarResults = ({
  data,
  excludeHeaders,
  handlePress,
  excludeSelf = false,
  swipeable = false,
}: UserSearchBarResultsProps) => {
  const {currentUserID} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  // Queried once for the whole list rather than per row. Favorites are not a pre-registration
  // concept, so the request is skipped in that mode.
  const {data: favorites} = useUserFavoritesQuery({enabled: !preRegistrationMode});
  const {data: mutes} = useUserMutesQuery({enabled: swipeable && !preRegistrationMode});
  const {data: blocks} = useUserBlocksQuery({enabled: swipeable && !preRegistrationMode});
  const {contains} = useUserHeader();

  return (
    <ListSection>
      {data &&
        data.map(user => {
          const excluded = isExcluded(user, excludeSelf, currentUserID, excludeHeaders ?? []);
          if (swipeable && !excluded) {
            return (
              <UserDirectoryListItem
                key={user.userID}
                userHeader={user}
                onPress={() => handlePress(user)}
                isFavorite={contains(favorites, user)}
                isMuted={contains(mutes, user)}
                isBlocked={contains(blocks, user)}
                isSelf={user.userID === currentUserID}
              />
            );
          }
          return (
            <UserListItem
              key={user.userID}
              userHeader={user}
              onPress={excluded ? undefined : () => handlePress(user)}
              disabled={excluded}
              isFavorite={contains(favorites, user)}
            />
          );
        })}
    </ListSection>
  );
};
