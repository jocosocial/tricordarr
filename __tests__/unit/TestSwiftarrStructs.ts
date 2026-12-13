import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {ResponseValidationError} from '#src/Libraries/Network/ResponseValidationError';
import {shouldRetryQuery} from '#src/Libraries/Network/Retry';
import {validateResponse, withValidatedData} from '#src/Libraries/Network/Validation';
import {parseSocketMessage} from '#src/Libraries/Network/Websockets';
import {DisabledFeatureSchema, PostContentDataSchema, UserHeaderSchema} from '#src/Structs/ControllerStructs';
import {
  SocketFezMemberChangeDataSchema,
  SocketFezPostDataSchema,
  SocketFezReactionDataSchema,
  SocketNotificationDataSchema,
} from '#src/Structs/SocketStructs';

import {Generator} from '#scripts/generate-swiftarr-structs';
import {parseSwiftSource} from '#scripts/lib/swiftarr-source';

// Websockets.ts opens sockets with the session and config; parseSocketMessage needs neither.
jest.mock('#src/Libraries/Network/APIClient', () => ({}));
jest.mock('#src/Libraries/Storage/SessionStorage', () => ({}));
jest.mock('#src/Libraries/Logger', () => {
  const logger = {debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()};
  return {createLogger: () => logger, __logger: logger};
});

const {__logger: mockLogger} = jest.requireMock('#src/Libraries/Logger');

const user = {userID: 'u1', username: 'grant'};

const notification = {
  type: {seamailUnreadMsg: {}},
  info: 'New message',
  contentID: 'fez1',
};

describe('parseSocketMessage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns a message that matches the schema', () => {
    const parsed = parseSocketMessage(JSON.stringify(notification), SocketNotificationDataSchema);
    expect(parsed).toEqual(notification);
    expect(mockLogger.error).not.toHaveBeenCalled();
  });

  it('drops a malformed frame', () => {
    expect(parseSocketMessage('{"type":', SocketNotificationDataSchema)).toBeUndefined();
    expect(mockLogger.error).toHaveBeenCalledWith('Failed to parse socket message', expect.anything());
  });

  it('drops a message with a wrong field type and logs the field', () => {
    const bad = {...notification, contentID: 42};
    expect(parseSocketMessage(JSON.stringify(bad), SocketNotificationDataSchema)).toBeUndefined();
    expect(mockLogger.error).toHaveBeenCalledWith(expect.stringContaining('contentID'));
  });

  it('keeps fields the schema does not know about', () => {
    const extra = {...notification, somethingNew: true};
    expect(parseSocketMessage(JSON.stringify(extra), SocketNotificationDataSchema)).toEqual(extra);
  });

  it('tells fez socket posts, member changes and reaction updates apart', () => {
    const schemas = [SocketFezPostDataSchema, SocketFezMemberChangeDataSchema, SocketFezReactionDataSchema];
    const post = {
      postID: 1,
      author: user,
      text: 'hi',
      timestamp: '2026-01-01T00:00:00Z',
      reactions: [],
      reactionRevision: 0,
    };
    const member = {user, joined: true};
    const reaction = {reactionUpdate: true, postID: 1, reactions: [], reactionRevision: 2};
    const matches = (message: object) => schemas.map(s => s.safeParse(message).success);
    expect(matches(post)).toEqual([true, false, false]);
    expect(matches(member)).toEqual([false, true, false]);
    expect(matches(reaction)).toEqual([false, false, true]);
  });
});

describe('API response validation', () => {
  const response = (data: unknown) => ({data, status: 200, statusText: 'OK', headers: {}, config: {}}) as never;

  it('returns the parsed body when it matches', () => {
    expect(validateResponse('/user/profile', user, UserHeaderSchema)).toEqual(user);
  });

  it('throws ResponseValidationError naming the endpoint and field', () => {
    const run = () => validateResponse('/user/profile', {userID: 1}, UserHeaderSchema);
    expect(run).toThrow(ResponseValidationError);
    expect(run).toThrow(
      expect.objectContaining({endpoint: '/user/profile', issues: expect.stringContaining('username')}),
    );
  });

  it('only validates an axios response when given a schema', () => {
    const bad = response({userID: 1});
    expect(withValidatedData('/x', bad)).toBe(bad);
    expect(() => withValidatedData('/x', bad, UserHeaderSchema)).toThrow(ResponseValidationError);
  });

  it('does not retry a response that failed validation', () => {
    const retry = shouldRetryQuery(3);
    expect(retry(0, new ResponseValidationError('/x', 'bad'))).toBe(false);
    expect(retry(0, new Error('network'))).toBe(true);
  });
});

describe('generated schemas', () => {
  it('decodes an unrecognized feature as unknown, like the Swift decoder', () => {
    const parsed = DisabledFeatureSchema.parse({appName: 'tricordarr', featureName: 'somethingNew'});
    expect(parsed.featureName).toBe(SwiftarrFeature.unknown);
  });

  it('rejects null for an optional field', () => {
    const post = {
      text: 'hi',
      images: [],
      postAsModerator: false,
      postAsTwitarrTeam: false,
      postAsCommunitySupport: false,
    };
    expect(PostContentDataSchema.safeParse(post).success).toBe(true);
    expect(PostContentDataSchema.safeParse({...post, idempotencyKey: null}).success).toBe(false);
  });
});

const fixture = `
/// A user.
public struct UserHeader: Content {
	/// The user's ID.
	var userID: UUID
	var displayName: String?
}

/// Something with a nested type.
public struct Holder: Content {
	var owner: UserHeader
	var owners: [UserHeader]?
	var rows: [Record]
	var counts: [String: Int]
	var label: ExplicitNull<String>
	var mode: Mode
	var special: Int
	var computed: Int { 3 }

	struct Record: Content {
		var name: String
	}
}

public struct Paginated<ResultClass>: Content where ResultClass: Content {
	var items: [ResultClass]
}

struct NotContent {
	var ignored: String
}
`;

const fixtureConfig = {
  outputs: [{ts: 'src/Structs/Fixture.generated.ts', swift: [{path: 'Fixture.swift'}]}],
  rename: {Record: 'HolderRecord'},
  enums: {Mode: {import: '#src/Enums/Mode', swift: 'Mode.swift'}} as Record<string, {import: string; swift: string}>,
  overrides: {'Holder.special': {ts: 'Special', zod: 'z.custom<Special>()', doc: 'Overridden.'}},
  localFields: {UserHeader: {_local: {ts: 'boolean', zod: 'z.boolean()', optional: true, doc: 'Local.'}}},
  exclude: [],
};

describe('generate-swiftarr-structs', () => {
  const render = (config = fixtureConfig) => {
    const gen = new Generator(config, {'Fixture.swift': parseSwiftSource(fixture)}, {});
    return {gen, text: gen.renderOutput(gen.outputs[0], '// header')};
  };

  it('renders interfaces and schemas from Swift structs', () => {
    const {gen, text} = render();
    expect(gen.errors).toEqual([]);
    expect(text).toContain("/** The user's ID. */\n  userID: string;");
    expect(text).toContain('displayName?: string;');
    expect(text).toContain('displayName: z.string().optional(),');
    expect(text).toContain('export const UserHeaderSchema: z.ZodType<UserHeader> = z.looseObject({');
    expect(text).not.toContain('NotContent');
    expect(text).not.toContain('computed');
  });

  it('references other structs through getters', () => {
    const {text} = render();
    expect(text).toContain('get owner() {\n    return UserHeaderSchema;\n  },');
    expect(text).toContain('get owners() {\n    return z.array(UserHeaderSchema).optional();\n  },');
  });

  it('applies renames, enums, dictionaries, ExplicitNull, overrides and local fields', () => {
    const {text} = render();
    expect(text).toContain('export interface HolderRecord {');
    expect(text).toContain('rows: HolderRecord[];');
    expect(text).toContain('counts: Record<string, number>;');
    expect(text).toContain('counts: z.record(z.string(), z.number()),');
    expect(text).toContain('label?: string | null;');
    expect(text).toContain('label: z.string().nullable().optional(),');
    expect(text).toContain("import {Mode} from '#src/Enums/Mode';");
    expect(text).toContain('mode: z.enum(Mode),');
    expect(text).toContain('special: Special;');
    expect(text).toContain('special: z.custom<Special>(),');
    expect(text).toContain('_local?: boolean;');
    expect(text).toContain('_local: z.boolean().optional(),');
  });

  it('renders a generic struct as a schema factory', () => {
    const {text} = render();
    expect(text).toContain('export interface Paginated<ResultClass> {');
    expect(text).toContain('resultClassSchema: z.ZodType<ResultClass>');
    expect(text).toContain('items: z.array(resultClassSchema),');
  });

  it('reports a field type it cannot map', () => {
    const {gen} = render({...fixtureConfig, enums: {}});
    expect(gen.errors).toEqual([expect.stringContaining('Holder.mode (Mode): unknown type Mode')]);
  });
});

const queryFixture = `
/// Sorting and paging.
public struct ListQuery: Content, PaginatedQuery {
	/// Seconds since 1970.
	var before: Date?
	var start: Int?
	var type: [Mode] = []
	var flag: Bool = false
	var id: UUID
}
`;

describe('generate-swiftarr-structs query outputs', () => {
  const renderQuery = (query: boolean) => {
    const config = {
      ...fixtureConfig,
      outputs: [{ts: 'src/Structs/Fixture.generated.ts', query, swift: [{path: 'Fixture.swift'}]}],
    };
    const gen = new Generator(config, {'Fixture.swift': parseSwiftSource(queryFixture)}, {});
    return {gen, text: gen.renderOutput(gen.outputs[0], '// header')};
  };

  it('types a Date as seconds since 1970 instead of an ISO string', () => {
    const {gen, text} = renderQuery(true);
    expect(gen.errors).toEqual([]);
    expect(text).toContain('before?: number;');
    expect(text).toContain('before: z.number().optional(),');
    expect(renderQuery(false).text).toContain('before?: string;');
  });

  it('makes a defaulted property optional, since its key may be left out of the URL', () => {
    const {text} = renderQuery(true);
    expect(text).toContain('type?: Mode[];');
    expect(text).toContain('flag?: boolean;');
    expect(text).toContain('id: string;');
    expect(renderQuery(false).text).toContain('flag: boolean;');
  });
});
