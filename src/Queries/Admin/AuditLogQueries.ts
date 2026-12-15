import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {ADMIN_AUDIT_LOG_ENDPOINT} from '#src/Queries/Admin/AdminCacheKeys';
import {useTokenAuthPaginationQuery} from '#src/Queries/TokenAuthQuery';
import {type AuditLogEntryData, AuditLogEntryDataSchema} from '#src/Structs/AdminControllerStructs';
import {type Paginated, PaginatedSchema} from '#src/Structs/ControllerStructs';
import type {AuditLogQuery} from '#src/Structs/QueryStructs';

/**
 * Paginated server audit log, newest first. `params` filters by time or event type; each filter caches separately.
 */
export const useAuditLogQuery = (params: AuditLogQuery = {}) => {
  const {canViewAuditLog} = useAdminAccess();
  return useTokenAuthPaginationQuery<Paginated<AuditLogEntryData>, AuditLogQuery>(
    ADMIN_AUDIT_LOG_ENDPOINT,
    {
      schema: PaginatedSchema(AuditLogEntryDataSchema),
      enabled: canViewAuditLog,
      // Actors and changed settings are sensitive, so they are not saved to the on-disk query cache.
      meta: {noDehydrate: true},
    },
    params,
  );
};
