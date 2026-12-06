import {
  withFavorite,
  withHeaderPatch,
  withNote,
  withProfile,
  withUsername,
} from '#src/Libraries/Users/UserCacheReduction';
import type {CurrentUserData, ProfilePublicData} from '#src/Structs/ControllerStructs';

const profile = (overrides: Partial<ProfilePublicData> = {}): ProfilePublicData => ({
  header: {userID: 'u1', username: 'alice', userImage: 'a.jpg'},
  realName: '',
  homeLocation: '',
  roomNumber: '',
  email: '',
  about: '',
  message: '',
  isFavorite: false,
  ...overrides,
});

describe('withFavorite', () => {
  it('sets the flag', () => {
    expect(withFavorite(profile(), {userID: 'u1'}, true)?.isFavorite).toBe(true);
  });

  it('returns the same object when the flag already matches', () => {
    const data = profile({isFavorite: true});
    expect(withFavorite(data, {userID: 'u1'}, true)).toBe(data);
  });

  it('ignores another user', () => {
    const data = profile();
    expect(withFavorite(data, {userID: 'u2'}, true)).toBe(data);
  });

  it('leaves an unloaded cache unloaded', () => {
    expect(withFavorite(undefined, {userID: 'u1'}, true)).toBeUndefined();
  });

  it('does not mutate its input', () => {
    const data = profile();
    withFavorite(data, {userID: 'u1'}, true);
    expect(data.isFavorite).toBe(false);
  });
});

describe('withProfile', () => {
  it('takes the edited fields but keeps the viewer note and favorite flag', () => {
    const old = profile({note: 'my note', isFavorite: true});
    const updated = profile({about: 'new about', note: undefined, isFavorite: false});
    const result = withProfile(old, {userID: 'u1'}, updated);
    expect(result?.about).toBe('new about');
    expect(result?.note).toBe('my note');
    expect(result?.isFavorite).toBe(true);
  });

  it('takes the edited header', () => {
    const updated = profile({header: {userID: 'u1', username: 'alice', displayName: 'Alice A'}});
    expect(withProfile(profile(), {userID: 'u1'}, updated)?.header.displayName).toBe('Alice A');
  });

  it('returns the same object when nothing differs', () => {
    const old = profile({note: 'n'});
    expect(withProfile(old, {userID: 'u1'}, profile({note: undefined}))).toBe(old);
  });

  it('ignores a cache for another user', () => {
    const old = profile({header: {userID: 'u2', username: 'bob'}});
    expect(withProfile(old, {userID: 'u1'}, profile())).toBe(old);
  });
});

describe('withNote', () => {
  it('sets and clears the note', () => {
    const withIt = withNote(profile(), {userID: 'u1'}, 'hello');
    expect(withIt?.note).toBe('hello');
    expect(withNote(withIt, {userID: 'u1'}, undefined)?.note).toBeUndefined();
  });

  it('returns the same object when the note already matches', () => {
    const data = profile({note: 'x'});
    expect(withNote(data, {userID: 'u1'}, 'x')).toBe(data);
    const bare = profile();
    expect(withNote(bare, {userID: 'u1'}, undefined)).toBe(bare);
  });

  it('ignores another user', () => {
    const data = profile();
    expect(withNote(data, {userID: 'u2'}, 'x')).toBe(data);
  });
});

describe('withHeaderPatch', () => {
  it('patches a field and keeps the rest', () => {
    const result = withHeaderPatch(profile(), {userID: 'u1'}, {username: 'alicia'});
    expect(result?.header).toEqual({userID: 'u1', username: 'alicia', userImage: 'a.jpg'});
  });

  it('clears a field patched to undefined', () => {
    const result = withHeaderPatch(profile(), {userID: 'u1'}, {userImage: undefined});
    expect(result?.header.userImage).toBeUndefined();
  });

  it('returns the same object when every field already matches', () => {
    const data = profile();
    expect(withHeaderPatch(data, {userID: 'u1'}, {userImage: 'a.jpg'})).toBe(data);
    const noImage = profile({header: {userID: 'u1', username: 'alice'}});
    expect(withHeaderPatch(noImage, {userID: 'u1'}, {userImage: undefined})).toBe(noImage);
  });

  it('ignores another user', () => {
    const data = profile();
    expect(withHeaderPatch(data, {userID: 'u2'}, {username: 'x'})).toBe(data);
  });
});

describe('withUsername', () => {
  const whoami = (username: string): CurrentUserData => ({
    userID: 'u1',
    username,
    isLoggedIn: true,
    accessLevel: 'verified' as CurrentUserData['accessLevel'],
    roles: [],
  });

  it('sets the username', () => {
    expect(withUsername(whoami('alice'), 'alicia').username).toBe('alicia');
  });

  it('returns the same object when it already matches', () => {
    const data = whoami('alice');
    expect(withUsername(data, 'alice')).toBe(data);
  });
});
