import type {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {getQuartermasterItemEndpoint, QUARTERMASTER_LIST_KEY} from '#src/Queries/Quartermaster/QuartermasterCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type QuartermasterData,
  QuartermasterDataSchema,
  type QuartermasterListData,
  QuartermasterListDataSchema,
} from '#src/Structs/ControllerStructs';
import type {QuartermasterListQuery} from '#src/Structs/QueryStructs';

interface QuartermasterListQueryOptions {
  category: QuartermasterCategory;
  mine?: boolean;
  search?: string;
  enabled?: boolean;
}

/**
 * Paginated Quartermastarr items in a category, optionally limited to the current user's own
 * items and/or a full-text search.
 *
 * Params are only included when set so that the query key is canonical -- the cache reducer
 * judges each cached list on `queryKey[1]`.
 */
export const useQuartermasterListQuery = ({category, mine, search, enabled = true}: QuartermasterListQueryOptions) => {
  const queryParams: QuartermasterListQuery = {
    category,
    ...(mine && {mine: true}),
    ...(search && {search}),
  };
  return useTokenAuthPaginationQuery<QuartermasterListData>(
    QUARTERMASTER_LIST_KEY,
    {schema: QuartermasterListDataSchema, enabled},
    queryParams,
  );
};

/**
 * A single Quartermastarr item.
 */
export const useQuartermasterItemQuery = (itemID?: string) => {
  return useTokenAuthQuery<QuartermasterData>(getQuartermasterItemEndpoint(itemID ?? ''), {
    schema: QuartermasterDataSchema,
    enabled: !!itemID,
  });
};
