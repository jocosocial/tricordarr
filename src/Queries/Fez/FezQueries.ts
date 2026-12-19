import {FezType} from '#src/Enums/FezType';
import type {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {getFezEndpoint, getFezListEndpoint} from '#src/Queries/Fez/FezCacheKeys';
import {type TokenAuthPaginationQueryOptionsTypeV2, useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type FezData, FezDataSchema, type FezListData, FezListDataSchema} from '#src/Structs/ControllerStructs';
import type {FezJoinedQuery, FezOpenQuery} from '#src/Structs/QueryStructs';
import type {FezListEndpoints} from '#src/Types';

// https://medium.com/@deshan.m/reusable-react-query-hooks-with-typescript-simplifying-api-calls-f2583b24c82a
interface FezQueryProps {
  fezID: string;
  options?: TokenAuthPaginationQueryOptionsTypeV2<FezData>;
}

/**
 * Gets a single Fez Chat.
 * @param fezID String of the Fez Chat ID.
 */
/** The fez detail query's options when a caller passes none: always refetch on focus and mount. */
export const defaultFezQueryOptions = {refetchOnWindowFocus: 'always', refetchOnMount: 'always'} as const;

export const useFezQuery = ({fezID, options = defaultFezQueryOptions}: FezQueryProps) => {
  return useTokenAuthPaginationQuery<FezData>(getFezEndpoint(fezID), {...options, schema: FezDataSchema});
};

// Mostly mirrors https://github.com/jocosocial/swiftarr/blob/master/Sources/swiftarr/Controllers/FezController.swift
interface FezListQueryOptions {
  cruiseDay?: number;
  fezType?: FezType | FezType[];
  hidePast?: boolean;
  endpoint?: FezListEndpoints;
  excludeFezType?: FezType | FezType[];
  options?: TokenAuthPaginationQueryOptionsTypeV2<FezListData>;
  lfgTypesOnly?: boolean;
  /** Only valid for the 'joined' and 'owner' endpoints; swiftarr ignores it elsewhere. */
  onlyNew?: boolean;
  /** Only valid for the 'joined' and 'owner' endpoints; swiftarr ignores it elsewhere. */
  favorite?: boolean;
  search?: string;
  matchID?: string;
  forUser?: keyof typeof PrivilegedUserAccounts;
}

export const useFezListQuery = ({
  cruiseDay,
  fezType,
  hidePast,
  endpoint = 'joined',
  excludeFezType,
  options = {refetchOnWindowFocus: 'always', refetchOnMount: 'always'},
  onlyNew,
  favorite,
  search,
  matchID,
  forUser,
  lfgTypesOnly,
}: FezListQueryOptions) => {
  const types = fezType === undefined ? undefined : [fezType].flat();
  const excludeTypes = excludeFezType ? [excludeFezType].flat() : undefined;
  // Heads up, Swiftarr is case-sensitive with query params. forUser != foruser.
  // The !== undefined is necessary because 0 is false-y.
  const openQueryParams: FezOpenQuery = {
    ...(cruiseDay !== undefined && {cruiseday: cruiseDay}),
    ...(types && {type: types}),
    ...(hidePast !== undefined && {hidePast: hidePast}),
    // lfgtypes is mutually exclusive with type.
    ...(lfgTypesOnly && {lfgtypes: lfgTypesOnly}),
    ...(search && {search: search}),
  };
  // Swiftarr's open list has no exclusion, participant, ID or mailbox filters, so only the other lists send them.
  const joinedQueryParams: FezJoinedQuery = {
    ...openQueryParams,
    ...(excludeTypes && {excludetype: excludeTypes}),
    ...(onlyNew !== undefined && {onlynew: onlyNew}),
    ...(favorite !== undefined && {favorite: favorite}),
    ...(matchID && {matchID: matchID}),
    ...(forUser !== undefined && {foruser: forUser.toLowerCase()}),
  };
  const queryParams = endpoint === 'open' ? openQueryParams : joinedQueryParams;
  return useTokenAuthPaginationQuery<FezListData>(
    getFezListEndpoint(endpoint),
    {...options, schema: FezListDataSchema},
    queryParams,
  );
};

export const useLfgListQuery = ({
  cruiseDay,
  fezType,
  hidePast = true, // this matches Swiftarr behavior
  endpoint = 'open',
  options = {refetchOnWindowFocus: 'always', refetchOnMount: 'always'},
  onlyNew,
  favorite,
  search,
  matchID,
}: FezListQueryOptions) => {
  return useFezListQuery({
    cruiseDay,
    fezType,
    hidePast,
    endpoint,
    excludeFezType: [FezTypeHelpers.privateEventTypes, FezTypeHelpers.seamailTypes].flat(),
    options,
    // Only use lfgTypesOnly when no specific type is selected, since they're mutually exclusive
    lfgTypesOnly: fezType ? undefined : true,
    onlyNew,
    favorite,
    search,
    matchID,
  });
};

/**
 * Lists Personal and Private Events. Defaults to the ones the user has joined; pass
 * `endpoint: 'owner'` for only the ones they created (the only list available during
 * pre-registration).
 */
export const usePersonalEventsQuery = ({
  cruiseDay,
  endpoint = 'joined',
  excludeFezType,
  onlyNew,
  search,
  hidePast,
  matchID,
  options = {refetchOnWindowFocus: 'always', refetchOnMount: 'always'},
  fezType = [FezType.privateEvent, FezType.personalEvent],
}: FezListQueryOptions) => {
  return useFezListQuery({
    cruiseDay,
    excludeFezType,
    fezType,
    hidePast,
    endpoint,
    options,
    onlyNew,
    search,
    matchID,
  });
};
