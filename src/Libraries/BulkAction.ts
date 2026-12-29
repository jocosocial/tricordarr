import type {InvalidateQueryFilters} from '@tanstack/react-query';

/** Variables of a write that a list's bulk action can send. */
export interface BulkActionProps {
  /** One of several writes from a selection. */
  isBulk?: boolean;
}

/** How a cache reducer's invalidation treats the queries. */
export type InvalidateOptions = Pick<InvalidateQueryFilters, 'refetchType'>;

/**
 * How a failed write invalidates after undoing itself. A single write refetches. One of several must only mark the
 * caches stale: a refetch can move rows that succeeded off the loaded pages, or bring back rows whose removal is still
 * on its way to the server.
 */
export const getRollbackInvalidateOptions = ({isBulk}: BulkActionProps): InvalidateOptions | undefined =>
  isBulk ? {refetchType: 'none'} : undefined;
