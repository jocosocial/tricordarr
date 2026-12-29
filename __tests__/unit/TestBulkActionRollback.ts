import * as React from 'react';
import {act, create} from 'react-test-renderer';

import {useFezMuteMutation} from '#src/Queries/Fez/FezMuteMutations';
import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';

/**
 * A failed write is undone and its caches invalidated. A single write then refetches, but one from a selection must
 * only mark the caches stale, so rows that succeeded don't move or come back.
 */

const mockInvalidate = jest.fn();
jest.mock('#src/Hooks/Forum/useForumCacheReducer', () => ({
  useForumCacheReducer: () => ({findForumListEntry: jest.fn(), updateMute: jest.fn(), invalidateForum: mockInvalidate}),
}));
jest.mock('#src/Hooks/Fez/useFezCacheReducer', () => ({
  useFezCacheReducer: () => ({updateMute: jest.fn(), invalidateFez: mockInvalidate}),
}));
jest.mock('#src/Hooks/User/useUserCacheReducer', () => ({
  useUserCacheReducer: () => ({updateFavorite: jest.fn(), invalidateUser: mockInvalidate}),
}));
jest.mock('#src/Context/Contexts/SwiftarrQueryClientContext', () => ({useSwiftarrQueryClient: () => ({})}));
// Hands back the hook-level options, so the test can fail a write without a query client.
jest.mock('#src/Queries/TokenAuthMutation', () => ({
  useTokenAuthMutation: (_mutationFn: unknown, options: unknown) => options,
}));

const header = {userID: 'u1', username: 'sam'};

const WRITES: [string, () => unknown, object, unknown[]][] = [
  [
    'forum relation',
    useForumRelationMutation,
    {forumID: 'f1', categoryID: 'c1', relationType: 'mute', action: 'create'},
    ['f1', 'c1'],
  ],
  ['chat mute', useFezMuteMutation, {fezID: 'z1', action: 'mute'}, ['z1']],
  ['user favorite', useUserFavoriteMutation, {header, action: 'unfavorite'}, [header, ['favorite']]],
];

/** Run the hook-level `onError` of a mutation hook, as a failed request would. */
const fail = (useMutationHook: () => unknown, variables: object) => {
  let options!: {onError: (error: Error, variables: object) => void};
  const Probe = () => {
    options = useMutationHook() as typeof options;
    return null;
  };
  act(() => {
    create(React.createElement(Probe));
  });
  options.onError(new Error('500'), variables);
};

describe.each(WRITES)('failed %s write', (_name, useMutationHook, variables, keys) => {
  beforeEach(() => jest.clearAllMocks());

  it('does not refetch when it is one of several', () => {
    fail(useMutationHook, {...variables, isBulk: true});
    expect(mockInvalidate).toHaveBeenCalledWith(...keys, {refetchType: 'none'});
  });

  it('refetches when it is the only one', () => {
    fail(useMutationHook, variables);
    expect(mockInvalidate).toHaveBeenCalledWith(...keys, undefined);
  });
});
