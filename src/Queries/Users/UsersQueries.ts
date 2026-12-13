import {useQueries} from '@tanstack/react-query';
import {z} from 'zod';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import type {UserMatchSort} from '#src/Enums/UserMatchSort';
import {shouldQueryEnable} from '#src/Libraries/Network/APIClient';
import {validateResponse} from '#src/Libraries/Network/Validation';
import {type TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  getUserFindEndpoint,
  getUserHeaderEndpoint,
  getUserMatchEndpoint,
  getUserProfileEndpoint,
} from '#src/Queries/User/UserCacheKeys';
import {
  type ProfilePublicData,
  ProfilePublicDataSchema,
  type UserHeader,
  UserHeaderSchema,
} from '#src/Structs/ControllerStructs';
import type {UserMatchQuery} from '#src/Structs/QueryStructs';

export const useUsersProfileQuery = (userID: string, options?: TokenAuthQueryOptionsType<ProfilePublicData>) => {
  return useTokenAuthQuery<ProfilePublicData>(getUserProfileEndpoint(userID), {
    ...options,
    schema: ProfilePublicDataSchema,
  });
};

/**
 * Load a user's header by ID. Disabled while `userID` is undefined. Screens that receive only a `userID` route param use this, with the caller
 * having seeded the cache through `useUserCacheReducer().primeHeader` so the first render is instant.
 */
export const useUsersHeaderQuery = (userID: string | undefined, options?: TokenAuthQueryOptionsType<UserHeader>) => {
  return useTokenAuthQuery<UserHeader>(getUserHeaderEndpoint(userID ?? ''), {
    ...options,
    enabled: userID !== undefined && options?.enabled !== false,
    schema: UserHeaderSchema,
  });
};

/**
 * Load several users' headers by ID, each under the same cache key as `useUsersHeaderQuery`. `data` is
 * undefined until every header is available, and keeps the order of `userIDs`.
 */
export const useUsersHeadersQuery = (userIDs: string[]) => {
  const {isLoggedIn} = useSession();
  const {disruptionDetected, apiGet, queryKeyExtraData} = useSwiftarrQueryClient();
  return useQueries({
    queries: userIDs.map(userID => {
      const endpoint = getUserHeaderEndpoint(userID);
      return {
        queryKey: [endpoint, undefined, ...queryKeyExtraData],
        queryFn: async () => {
          const response = await apiGet<UserHeader, undefined>(endpoint);
          return validateResponse(endpoint, response.data, UserHeaderSchema);
        },
        enabled: shouldQueryEnable(isLoggedIn, disruptionDetected, true),
      };
    }),
    combine: results => ({
      data: results.every(result => result.data !== undefined)
        ? results.map(result => result.data as UserHeader)
        : undefined,
      error: results.find(result => result.error)?.error ?? null,
      refetch: () => Promise.all(results.map(result => result.refetch())),
    }),
  });
};

interface UserMatchQueryProps {
  searchQuery: string;
  /** Restrict results to users who have favorited you. Distinct from sorting. */
  favorers?: boolean;
  /** Ordering of the results. Omitted from the request when undefined, leaving the server default. */
  sort?: UserMatchSort;
  autoSearchLength?: number;
  options?: TokenAuthQueryOptionsType<UserHeader[]>;
}

/**
 * Search for users by a partial match against any of their names.
 */
export const useUserMatchQuery = ({
  searchQuery,
  favorers,
  sort,
  autoSearchLength = 2,
  options,
}: UserMatchQueryProps) => {
  const queryParams: UserMatchQuery = {
    ...(favorers !== undefined && {favorers: favorers}),
    ...(sort !== undefined && {sort: sort}),
  };
  return useTokenAuthQuery<UserHeader[], UserMatchQuery>(
    getUserMatchEndpoint(searchQuery),
    {
      schema: z.array(UserHeaderSchema),
      ...(autoSearchLength !== undefined ? {enabled: searchQuery.length >= autoSearchLength} : {}),
      ...options,
    },
    queryParams,
  );
};

/**
 * Lookup a user by exact username. A miss is an HTTP 404 and is not retried.
 */
export const useUserFindQuery = (username: string, options?: TokenAuthQueryOptionsType<UserHeader>) => {
  return useTokenAuthQuery<UserHeader>(getUserFindEndpoint(username), {...options, schema: UserHeaderSchema});
};
