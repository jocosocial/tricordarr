import {type InfiniteData, QueryClient} from '@tanstack/react-query';
import * as React from 'react';
import {act, create} from 'react-test-renderer';

import {useForumRelationMutation} from '#src/Queries/Forum/ForumThreadRelationMutations';
import type {ForumListData, ForumSearchData} from '#src/Structs/ControllerStructs';

/**
 * Undoing a failed unfavorite or unmute has to put the thread back in its list, even when that list was the only
 * cache holding it. A failure in a bulk action does not refetch, so nothing else would bring the row back.
 */

let mockQueryClient: QueryClient;
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => mockQueryClient,
}));
jest.mock('#src/Context/Contexts/ConfigContext', () => ({
  useConfig: () => ({appConfig: {userPreferences: {}}}),
}));
jest.mock('#src/Context/Contexts/SessionContext', () => ({useSession: () => ({})}));
jest.mock('uuid', () => ({v4: () => 'id'}));
jest.mock('#src/Context/Contexts/SwiftarrQueryClientContext', () => ({useSwiftarrQueryClient: () => ({})}));
jest.mock('#src/Queries/TokenAuthMutation', () => ({
  useTokenAuthMutation: (_mutationFn: unknown, options: unknown) => options,
}));

interface Options {
  onMutate: (variables: object) => unknown;
  onError: (error: Error, variables: object, context: unknown) => void;
}

const thread = {
  forumID: 'f1',
  title: 'Thread',
  isFavorite: true,
  isMuted: true,
  createdAt: '2026-01-01T00:00:00Z',
  lastPostAt: '2026-01-01T00:00:00Z',
} as ForumListData;

describe.each([
  ['favorite', '/forum/favorites'],
  ['mute', '/forum/mutes'],
] as const)('failed bulk removal of a %s', (relationType, endpoint) => {
  it('puts the thread back in its list', () => {
    mockQueryClient = new QueryClient();
    mockQueryClient.setQueryData([endpoint], {pages: [{forumThreads: [thread]}], pageParams: [0]});
    const listed = () =>
      mockQueryClient
        .getQueryData<InfiniteData<ForumSearchData>>([endpoint])!
        .pages.flatMap(page => page.forumThreads.map(entry => entry.forumID));

    let options!: Options;
    const Probe = () => {
      options = useForumRelationMutation() as unknown as Options;
      return null;
    };
    act(() => {
      create(React.createElement(Probe));
    });
    const variables = {forumID: 'f1', relationType, action: 'delete', isBulk: true};

    const context = options.onMutate(variables);
    expect(listed()).toEqual([]);
    options.onError(new Error('500'), variables, context);
    expect(listed()).toEqual(['f1']);
    mockQueryClient.clear();
  });
});
