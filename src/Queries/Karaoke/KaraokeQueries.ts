import {z} from 'zod';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {
  getKaraokeSongEndpoint,
  KARAOKE_LATEST_ENDPOINT,
  KARAOKE_SONGS_ENDPOINT,
} from '#src/Queries/Karaoke/KaraokeCacheKeys';
import {useOpenPaginationQuery, useOpenQuery} from '#src/Queries/OpenQuery';
import type {PaginationQueryParams} from '#src/Queries/Pagination';
import type {TokenAuthPaginationQueryOptionsTypeV2} from '#src/Queries/TokenAuthQuery';
import {
  type KaraokePerformedSongsResult,
  KaraokePerformedSongsResultSchema,
  type KaraokeSongData,
  KaraokeSongDataSchema,
  type KaraokeSongResponseData,
  KaraokeSongResponseDataSchema,
  type Paginator,
  PaginatorSchema,
} from '#src/Structs/ControllerStructs';

/** Params for GET /api/v3/karaoke/latest. */
interface KaraokeLatestQueryParams extends PaginationQueryParams {
  search?: string;
}

/** Params for GET /api/v3/karaoke (search/favorites). */
interface KaraokeSongsQueryParams extends PaginationQueryParams {
  search?: string;
  favorite?: boolean;
}

/** Response shape with paginator for infinite query (search returns totalSongs/start/limit). */
export interface KaraokeSongResponseWithPaginator extends KaraokeSongResponseData {
  paginator: Paginator;
}

/** Schema for `KaraokeSongResponseWithPaginator`, the page `fetchKaraokeSongsPage` builds. */
const KaraokeSongResponseWithPaginatorSchema: z.ZodType<KaraokeSongResponseWithPaginator> = z.intersection(
  KaraokeSongResponseDataSchema,
  z.looseObject({paginator: PaginatorSchema}),
);

/**
 * GET /api/v3/karaoke/latest – recent performances. Swiftarr GETs are flex routes (optional
 * auth), so this uses `useOpenPaginationQuery`. `isFavorite` on each result is `false` for a
 * logged-out request.
 */
export const useKaraokeLatestQuery = (
  params: {search?: string; options?: TokenAuthPaginationQueryOptionsTypeV2<KaraokePerformedSongsResult>} = {},
) => {
  const {search, options} = params;
  return useOpenPaginationQuery<KaraokePerformedSongsResult, KaraokeLatestQueryParams>(
    KARAOKE_LATEST_ENDPOINT,
    {...options, schema: KaraokePerformedSongsResultSchema},
    {
      ...(search && search.trim() && {search: search.trim()}),
    },
  );
};

async function fetchKaraokeSongsPage(
  apiGet: ReturnType<typeof useSwiftarrQueryClient>['apiGet'],
  queryParams: KaraokeSongsQueryParams,
  pageParam: PaginationQueryParams,
): Promise<KaraokeSongResponseWithPaginator> {
  const {data} = await apiGet<KaraokeSongResponseData, KaraokeSongsQueryParams>(
    KARAOKE_SONGS_ENDPOINT,
    {
      ...queryParams,
      ...(pageParam?.start !== undefined && {start: pageParam.start}),
      ...(pageParam?.limit !== undefined && {limit: pageParam.limit}),
    },
    {schema: KaraokeSongResponseDataSchema},
  );
  return {
    ...data,
    paginator: {total: data.totalSongs, start: data.start, limit: data.limit},
  };
}

/**
 * GET /api/v3/karaoke – search and favorites. Swiftarr GETs are flex routes (optional auth), so
 * this is disabled only by session hydration / connectivity, not login state. `isFavorite` on
 * each result is `false` for a logged-out request. `favorite` filtering requires a token;
 * callers must hide the UI that would request it while logged out (see
 * KaraokeFavoritesListScreen, which stays behind LoggedInScreen).
 * Only run when search (≥3 chars, or single letter, or #) or favorite === true.
 */
export const useKaraokeSongsQuery = (params: {
  search?: string;
  favorite?: boolean;
  options?: TokenAuthPaginationQueryOptionsTypeV2<KaraokeSongResponseWithPaginator>;
}) => {
  const {search, favorite, options} = params;
  const {apiGet} = useSwiftarrQueryClient();
  const trimmedSearch = search?.trim() ?? '';
  const searchAllowed = trimmedSearch.length >= 3 || trimmedSearch.length === 1 || trimmedSearch === '#';

  const queryParams: KaraokeSongsQueryParams = {
    ...(favorite && {favorite: true}),
    ...(trimmedSearch && {search: trimmedSearch}),
  };

  return useOpenPaginationQuery<KaraokeSongResponseWithPaginator, KaraokeSongsQueryParams>(
    KARAOKE_SONGS_ENDPOINT,
    {
      schema: KaraokeSongResponseWithPaginatorSchema,
      ...options,
      enabled: options?.enabled !== false && (searchAllowed || favorite === true),
      queryFn: ctx => fetchKaraokeSongsPage(apiGet, queryParams, ctx.pageParam),
    },
    queryParams,
  );
};

/**
 * GET /api/v3/karaoke/:song_id – single song. Flex auth.
 */
export const useKaraokeSongQuery = (songID: string, options?: {enabled?: boolean}) => {
  return useOpenQuery<KaraokeSongData>(getKaraokeSongEndpoint(songID), {
    schema: KaraokeSongDataSchema,
    ...options,
    enabled: options?.enabled !== false && !!songID,
  });
};
