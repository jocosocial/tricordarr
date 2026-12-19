import type {
  CurrentUserData,
  KeywordData,
  ProfilePublicData,
  UserHeader,
  UserNotificationData,
} from '#src/Structs/ControllerStructs';

/** True when every own key of `a` and `b` is strictly equal. */
const shallowEqual = (a: object, b: object): boolean => {
  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const aKeys = Object.keys(aRecord);
  return aKeys.length === Object.keys(bRecord).length && aKeys.every(key => aRecord[key] === bRecord[key]);
};

/**
 * Set the viewer's favorite flag on a cached profile. Applies only to the profile of `params.userID`,
 * and returns the same object when the flag already matches.
 */
export function withFavorite(
  oldData: ProfilePublicData | undefined,
  params: {userID: string},
  isFavorite: boolean,
): ProfilePublicData | undefined {
  if (!oldData || oldData.header.userID !== params.userID || oldData.isFavorite === isFavorite) {
    return oldData;
  }
  return {...oldData, isFavorite};
}

/**
 * Replace a cached profile with the one a profile edit returned. Swiftarr builds that response
 * without the viewer's note, and the edit cannot change the viewer's favorite flag, so both are kept
 * from the cached profile. Applies only to the same user, and returns the same object when nothing
 * differs.
 */
export function withProfile(
  oldData: ProfilePublicData | undefined,
  params: {userID: string},
  updated: ProfilePublicData,
): ProfilePublicData | undefined {
  if (!oldData || oldData.header.userID !== params.userID || updated.header.userID !== params.userID) {
    return oldData;
  }
  const next: ProfilePublicData = {...updated, note: oldData.note, isFavorite: oldData.isFavorite};
  const unchanged = shallowEqual({...next, header: undefined}, {...oldData, header: undefined});
  return unchanged && shallowEqual(next.header, oldData.header) ? oldData : next;
}

/**
 * Set (or with `undefined`, clear) the viewer's private note on a cached profile. Applies only to the
 * profile of `params.userID`, and returns the same object when the note already matches.
 */
export function withNote(
  oldData: ProfilePublicData | undefined,
  params: {userID: string},
  note: string | undefined,
): ProfilePublicData | undefined {
  if (!oldData || oldData.header.userID !== params.userID || oldData.note === note) {
    return oldData;
  }
  return {...oldData, note};
}

/**
 * Merge `patch` into the header of a cached profile. Applies only to the profile of `params.userID`,
 * and returns the same object when every patched field already matches. A patched field set to
 * `undefined` clears it, as removing an avatar does.
 */
export function withHeaderPatch(
  oldData: ProfilePublicData | undefined,
  params: {userID: string},
  patch: Partial<UserHeader>,
): ProfilePublicData | undefined {
  if (!oldData || oldData.header.userID !== params.userID) {
    return oldData;
  }
  const header = oldData.header as unknown as Record<string, unknown>;
  const unchanged = Object.entries(patch).every(([key, value]) => header[key] === value);
  return unchanged ? oldData : {...oldData, header: {...oldData.header, ...patch}};
}

/** Set the username on the current user's whoami data. Returns the same object when it already matches. */
export function withUsername(data: CurrentUserData, username: string): CurrentUserData {
  return data.username === username ? data : {...data, username};
}

/**
 * Replace a cached keyword list with the one Swiftarr returned from an add or remove. The response is
 * the full list, so nothing is merged. An unloaded cache stays unloaded, and the same object is
 * returned when the list is unchanged.
 */
export function withKeywords(oldData: KeywordData | undefined, next: KeywordData): KeywordData | undefined {
  if (!oldData) {
    return oldData;
  }
  const unchanged =
    oldData.keywords.length === next.keywords.length && oldData.keywords.every((word, i) => word === next.keywords[i]);
  return unchanged ? oldData : next;
}

/**
 * Drop a removed alert word from the notification aggregate's per-word hit counts. Removing a word
 * fixes that outcome. Adding one cannot be patched: its hit counts come from the server.
 */
export function withoutAlertword(
  oldData: UserNotificationData | undefined,
  keyword: string,
): UserNotificationData | undefined {
  if (!oldData || !oldData.alertWords.some(entry => entry.alertword === keyword)) {
    return oldData;
  }
  return {...oldData, alertWords: oldData.alertWords.filter(entry => entry.alertword !== keyword)};
}
