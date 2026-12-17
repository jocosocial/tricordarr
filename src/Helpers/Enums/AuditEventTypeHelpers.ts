import {AuditEventType} from '#src/Enums/AuditEventType';

/**
 * Labels and the ordered list of server audit log event types.
 */
export const AuditEventTypeHelpers = {
  /** Every event type, in the order the filter menu lists them. */
  all: [
    AuditEventType.settingsChanged,
    AuditEventType.contentAutoQuarantined,
    AuditEventType.roleGranted,
    AuditEventType.roleRevoked,
    AuditEventType.accessLevelChanged,
    AuditEventType.authRateLimitsCleared,
    AuditEventType.locationsSynced,
  ] as const,

  /** User-readable name for an event type, matching Swiftarr's `AuditEventType.visibleName()`. */
  getLabel: (eventType: AuditEventType): string => {
    switch (eventType) {
      case AuditEventType.settingsChanged:
        return 'Settings Changed';
      case AuditEventType.contentAutoQuarantined:
        return 'Content Auto-Quarantined';
      case AuditEventType.roleGranted:
        return 'Role Granted';
      case AuditEventType.roleRevoked:
        return 'Role Revoked';
      case AuditEventType.accessLevelChanged:
        return 'Access Level Changed';
      case AuditEventType.authRateLimitsCleared:
        return 'Auth Rate Limits Cleared';
      case AuditEventType.locationsSynced:
        return 'Locations Synced from Sched';
    }
  },
};
