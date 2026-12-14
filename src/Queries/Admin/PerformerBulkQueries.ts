import {
  ADMIN_PERFORMER_BULK_VERIFY_ENDPOINT,
  ADMIN_PERFORMER_LINK_VERIFY_ENDPOINT,
} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type EventPerformerValidationData,
  EventPerformerValidationDataSchema,
  type PerformerUpdateDifferenceData,
  PerformerUpdateDifferenceDataSchema,
} from '#src/Structs/AdminControllerStructs';
import type {BulkPerformerVerifyQuery} from '#src/Structs/QueryStructs';

/**
 * The diff between the staged bulk performer import and the database. `overwrite` previews an
 * overwrite-mode apply instead of a merge-mode one. Each mode is its own cache entry.
 */
export const usePerformerBulkVerifyQuery = ({overwrite = false}: {overwrite?: boolean} = {}, options = {}) => {
  const params: BulkPerformerVerifyQuery | undefined = overwrite ? {overwrite: true} : undefined;
  return useTokenAuthQuery<PerformerUpdateDifferenceData, BulkPerformerVerifyQuery | undefined>(
    ADMIN_PERFORMER_BULK_VERIFY_ENDPOINT,
    {...options, schema: PerformerUpdateDifferenceDataSchema},
    params,
  );
};

/** Counts and errors from checking the staged performer link spreadsheet. */
export const usePerformerLinkVerifyQuery = (options = {}) => {
  return useTokenAuthQuery<EventPerformerValidationData>(ADMIN_PERFORMER_LINK_VERIFY_ENDPOINT, {
    ...options,
    schema: EventPerformerValidationDataSchema,
  });
};
