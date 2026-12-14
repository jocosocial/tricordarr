import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {FezType} from '#src/Enums/FezType';
import {decodeRouteParams} from '#src/Libraries/Navigation/RouteParams';
import {
  ForumCategoryParamsSchema,
  ForumPostEditParamsSchema,
  ForumThreadParamsSchema,
} from '#src/Navigation/RouteParams/ForumRouteParams';
import {
  FezIDParamsSchema,
  LfgAddParticipantParamsSchema,
  LfgListParamsSchema,
} from '#src/Navigation/RouteParams/LfgRouteParams';
import {RouteParamsScreen} from '#src/Screens/Checkpoint/RouteParamsScreen';

let mockParams: Record<string, unknown> | undefined;
jest.mock('@react-navigation/native', () => ({useRoute: () => ({params: mockParams})}));
jest.mock('#src/Context/Contexts/SwiftarrQueryClientContext', () => ({
  useSwiftarrQueryClient: () => ({serverUrl: 'https://twitarr.test'}),
}));
jest.mock('#src/Screens/SiteUI/SiteUIScreenBase', () => ({
  SiteUIScreenBase: ({initialUrl}: {initialUrl: string}) => `web:${initialUrl}`,
}));

const FORUM_ID = '0b9c1e0e-62f6-4e0e-9b7a-3f5f1d6a2c11';

describe('decodeRouteParams', () => {
  it('passes typed params from navigate through', () => {
    expect(decodeRouteParams(ForumThreadParamsSchema, {forumID: FORUM_ID, initialReadCount: 4})).toEqual({
      valid: true,
      params: {forumID: FORUM_ID, initialReadCount: 4},
    });
  });

  it('decodes strings from a URL like a query', () => {
    expect(
      decodeRouteParams(ForumThreadParamsSchema, {forumID: FORUM_ID, initialReadCount: '4', initialPostCount: '10'}),
    ).toEqual({valid: true, params: {forumID: FORUM_ID, initialReadCount: 4, initialPostCount: 10}});
    expect(decodeRouteParams(LfgListParamsSchema, {endpoint: 'joined', onlyNew: 'on', cruiseDay: '2'})).toEqual({
      valid: true,
      params: {endpoint: 'joined', onlyNew: true, cruiseDay: 2},
    });
    expect(decodeRouteParams(LfgAddParticipantParamsSchema, {fezID: FORUM_ID, fezType: 'meetup'})).toEqual({
      valid: true,
      params: {fezID: FORUM_ID, fezType: FezType.meetup},
    });
  });

  it('treats a screen opened without params as all-optional', () => {
    expect(decodeRouteParams(LfgListParamsSchema, undefined)).toEqual({valid: true, params: {}});
  });

  it('drops an optional param it cannot read and keeps the rest', () => {
    expect(
      decodeRouteParams(ForumThreadParamsSchema, {
        forumID: FORUM_ID,
        initialReadCount: '4.5',
        asPrivilegedUser: 'root',
      }),
    ).toEqual({valid: true, params: {forumID: FORUM_ID}});
    expect(decodeRouteParams(LfgListParamsSchema, {endpoint: 'nonsense', cruiseDay: 'x'})).toEqual({
      valid: true,
      params: {},
    });
  });

  it('is invalid when a required ID is missing or has the wrong format', () => {
    expect(decodeRouteParams(ForumThreadParamsSchema, {}).valid).toBe(false);
    expect(decodeRouteParams(ForumThreadParamsSchema, {forumID: 'notauuid'}).valid).toBe(false);
    expect(decodeRouteParams(ForumCategoryParamsSchema, {categoryID: 'search'}).valid).toBe(false);
    expect(decodeRouteParams(FezIDParamsSchema, undefined).valid).toBe(false);
    expect(decodeRouteParams(ForumPostEditParamsSchema, {postID: 'abc'}).valid).toBe(false);
    expect(decodeRouteParams(ForumPostEditParamsSchema, {postID: '123'}).valid).toBe(true);
  });

  it('is invalid when a required enum has an unknown value', () => {
    expect(decodeRouteParams(LfgAddParticipantParamsSchema, {fezID: FORUM_ID, fezType: 'party'}).valid).toBe(false);
  });
});

describe('RouteParamsScreen', () => {
  const render = () => {
    const Child = () => <>screen</>;
    let renderer: ReactTestRenderer;
    act(() => {
      renderer = create(
        <RouteParamsScreen schema={ForumThreadParamsSchema} urlPath={'/forum/notauuid'}>
          <Child />
        </RouteParamsScreen>,
      );
    });
    return renderer!.toJSON();
  };

  it('renders the screen for valid params', () => {
    mockParams = {forumID: FORUM_ID};
    expect(render()).toBe('screen');
  });

  it('shows the web UI page for the URL when an ID is not a UUID', () => {
    mockParams = {forumID: 'notauuid'};
    expect(render()).toBe('web:https://twitarr.test/forum/notauuid');
  });
});
