import {z} from 'zod';

import type {UserMatchSort} from '#src/Enums/UserMatchSort';
import {type TokenAuthQueryOptionsType, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {getUserFindEndpoint, getUserMatchEndpoint, getUserProfileEndpoint} from '#src/Queries/User/UserCacheKeys';
import {
  type ProfilePublicData,
  ProfilePublicDataSchema,
  type UserHeader,
  UserHeaderSchema,
} from '#src/Structs/ControllerStructs';

export const useUsersProfileQuery = (userID: string, options?: TokenAuthQueryOptionsType<ProfilePublicData>) => {
  return useTokenAuthQuery<ProfilePublicData>(getUserProfileEndpoint(userID), {
    ...options,
    schema: ProfilePublicDataSchema,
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
  return useTokenAuthQuery<UserHeader[]>(
    getUserMatchEndpoint(searchQuery),
    {
      schema: z.array(UserHeaderSchema),
      ...(autoSearchLength !== undefined ? {enabled: searchQuery.length >= autoSearchLength} : {}),
      ...options,
    },
    {
      ...(favorers !== undefined && {favorers: favorers}),
      ...(sort !== undefined && {sort: sort}),
    },
  );
};

/**
 * Lookup a user by exact username. A miss is an HTTP 404 and is not retried.
 */
export const useUserFindQuery = (username: string, options?: TokenAuthQueryOptionsType<UserHeader>) => {
  return useTokenAuthQuery<UserHeader>(getUserFindEndpoint(username), {...options, schema: UserHeaderSchema});
};
