import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {getBoardgameEndpoint} from '#src/Queries/Boardgames/BoardgameCacheKeys';
import {getEventEndpoint} from '#src/Queries/Events/EventCacheKeys';
import {getFezEndpoint} from '#src/Queries/Fez/FezCacheKeys';
import {getForumThreadEndpoint} from '#src/Queries/Forum/ForumCacheKeys';
import {getHuntEndpoint, getHuntPuzzleEndpoint} from '#src/Queries/Hunts/HuntCacheKeys';
import {getPerformerEndpoint} from '#src/Queries/Performer/PerformerCacheKeys';
import {getQuartermasterItemEndpoint} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';
import {getUserHeaderEndpoint} from '#src/Queries/User/UserCacheKeys';

/**
 * How to find a link target's title in the query cache without fetching it: which detail endpoint the
 * target's screen reads, and which field of the cached data is its title.
 */
export interface LinkTitleRule {
  /** Detail endpoint (the first slot of the query key) for the route's params, or undefined if they lack the ID. */
  endpoint: (params: Record<string, unknown>) => string | undefined;
  /** The title in the cached detail data, or undefined if the data is not the expected shape. */
  title: (data: unknown) => string | undefined;
}

/** What a link resolves to for the purpose of titling it. `endpoint` is undefined when the title needs no cache. */
export interface LinkTitleTarget {
  screen: string;
  endpoint?: string;
  rule: LinkTitleRule;
  /** A title the link itself carries, such as the username in a profile link. */
  inlineTitle?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const stringField = (value: unknown, field: string): string | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const fieldValue = value[field];
  return typeof fieldValue === 'string' && fieldValue.length > 0 ? fieldValue : undefined;
};

/**
 * Paginated detail queries (forum threads, fezzes) cache `InfiniteData`, whose first page is the detail
 * struct. Other detail queries cache the struct directly.
 */
const unwrapFirstPage = (data: unknown): unknown => {
  if (isRecord(data) && Array.isArray(data.pages)) {
    return data.pages[0];
  }
  return data;
};

const idParam = (name: string) => (params: Record<string, unknown>) => {
  const value = params[name];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
};

const withID =
  (param: string, endpoint: (id: string) => string) =>
  (params: Record<string, unknown>): string | undefined => {
    const id = idParam(param)(params);
    return id === undefined ? undefined : endpoint(id);
  };

const fezRule: LinkTitleRule = {
  endpoint: withID('fezID', getFezEndpoint),
  title: data => stringField(unwrapFirstPage(data), 'title'),
};

const userHeaderRule: LinkTitleRule = {
  endpoint: withID('userID', getUserHeaderEndpoint),
  title: data => {
    const username = stringField(data, 'username');
    return username === undefined ? undefined : `@${username}`;
  },
};

/** Title rules by screen name, for each link target whose detail screen caches something with a title. */
export const linkTitleRules: Partial<Record<string, LinkTitleRule>> = {
  ForumThreadScreen: {
    endpoint: withID('forumID', getForumThreadEndpoint),
    title: data => stringField(unwrapFirstPage(data), 'title'),
  },
  LfgScreen: fezRule,
  LfgChatScreen: fezRule,
  SeamailChatScreen: fezRule,
  PrivateEventChatScreen: fezRule,
  EventScreen: {
    endpoint: withID('eventID', getEventEndpoint),
    title: data => stringField(data, 'title'),
  },
  UserProfileScreen: userHeaderRule,
  PerformerScreen: {
    endpoint: withID('id', getPerformerEndpoint),
    title: data => stringField(isRecord(data) ? data.header : undefined, 'name'),
  },
  BoardgameScreen: {
    endpoint: withID('boardgameID', getBoardgameEndpoint),
    title: data => stringField(data, 'gameName'),
  },
  HuntScreen: {
    endpoint: withID('huntID', getHuntEndpoint),
    title: data => stringField(data, 'title'),
  },
  HuntPuzzleScreen: {
    endpoint: withID('puzzleID', getHuntPuzzleEndpoint),
    title: data => stringField(data, 'title'),
  },
  QuartermasterItemScreen: {
    endpoint: withID('itemID', getQuartermasterItemEndpoint),
    title: data => stringField(data, 'itemName'),
  },
};

/**
 * Work out where a link's title would come from. Uses the same matcher as opening the link, so a link is
 * titled from the screen it actually opens. Returns undefined for a path that opens no titled screen.
 *
 * @param path - Link path without scheme or host, e.g. `forum/abc123?startPost=4`
 */
export const getLinkTitleTarget = (path: string): LinkTitleTarget | undefined => {
  const resolved = resolveInAppLink(path);
  if (!resolved || resolved.internal) {
    return undefined;
  }
  const params = (resolved.params ?? {}) as Record<string, unknown>;
  if (resolved.screen === 'UsernameProfileScreen') {
    const username = idParam('username')(params);
    return username === undefined
      ? undefined
      : {
          screen: resolved.screen,
          rule: {endpoint: () => undefined, title: () => undefined},
          inlineTitle: `@${username}`,
        };
  }
  const rule = linkTitleRules[resolved.screen];
  if (!rule) {
    return undefined;
  }
  const endpoint = rule.endpoint(params);
  return endpoint === undefined ? undefined : {screen: resolved.screen, endpoint, rule};
};

/**
 * Cut a title down to fit in a link pill inside running text.
 *
 * @param title - The full title
 * @param maxLength - Longest result, ellipsis included
 */
export const truncateLinkTitle = (title: string, maxLength = 40): string => {
  const trimmed = title.trim().replace(/\s+/g, ' ');
  return trimmed.length <= maxLength ? trimmed : `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
};
