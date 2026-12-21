import {useMemo} from 'react';

import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';

export interface AdminAccess {
  canManageAnnouncements: boolean;
  canManageThemes: boolean;
  canManageClientApps: boolean;
  canManageLocations: boolean;
  canViewSettings: boolean;
  canEditSettings: boolean;
  canViewRollup: boolean;
  canViewAuditLog: boolean;
  canManageSchedule: boolean;
  canManageDailyReports: boolean;
  canReloadNotifications: boolean;
  canClearAuthRateLimits: boolean;
  canAssignDiscordRegCodes: boolean;
  canManageRoles: boolean;
  canManageAccessLevels: boolean;
  canPromoteTHO: boolean;
  canBulkUser: boolean;
  canReloadTimeZones: boolean;
  canReloadSeeds: boolean;
}

/**
 * Per-capability privilege flags for the Server Admin UI, matching Swiftarr's AdminController and
 * SiteAdminController. Screen-level checkpoints read `usePrivilege` directly; this hook is for the
 * finer-grained "can this user do X" questions within a screen.
 * TwitarrTeam includes THO and Admin via UserAccessLevelHelpers.hasAccess.
 */
export const useAdminAccess = (): AdminAccess => {
  const {hasTwitarrTeam, hasTHO, hasAdmin} = usePrivilege();

  return useMemo(() => {
    return {
      canManageAnnouncements: hasTwitarrTeam,
      canManageThemes: hasTwitarrTeam,
      canManageClientApps: hasTwitarrTeam,
      canManageLocations: hasTwitarrTeam,
      canViewSettings: hasTwitarrTeam,
      canEditSettings: hasAdmin,
      canViewRollup: hasTwitarrTeam,
      canViewAuditLog: hasTwitarrTeam,
      canManageSchedule: hasTwitarrTeam,
      canManageDailyReports: hasTwitarrTeam,
      canReloadNotifications: hasTwitarrTeam,
      canClearAuthRateLimits: hasTwitarrTeam,
      canAssignDiscordRegCodes: hasTwitarrTeam,
      canManageRoles: hasTHO,
      canManageAccessLevels: hasTHO,
      canPromoteTHO: hasAdmin,
      canBulkUser: hasAdmin,
      canReloadTimeZones: hasAdmin,
      canReloadSeeds: hasAdmin,
    };
  }, [hasAdmin, hasTHO, hasTwitarrTeam]);
};
