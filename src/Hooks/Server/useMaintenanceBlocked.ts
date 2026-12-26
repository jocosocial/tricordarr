import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {isBlockedByMaintenance} from '#src/Libraries/Network/ServerAccess';
import {MAINTENANCE_EXEMPT_ENDPOINTS} from '#src/Queries/Client/ClientCacheKeys';

/**
 * Whether the server's maintenance mode currently blocks the current user (logged out: any
 * restriction; logged in: access level below the server's minimum).
 */
export const useMaintenanceBlocked = () => {
  const {isAccessRestricted, minAccessLevel} = useClientSettings();
  const {isLoggedIn, currentAccount} = useSession();
  return isBlockedByMaintenance({
    isRestricted: isAccessRestricted,
    minAccessLevel,
    accessLevel: isLoggedIn ? (currentAccount?.accessLevel ?? UserAccessLevel.unverified) : undefined,
  });
};

/**
 * Whether a query to this endpoint should be held back because the server is in maintenance mode
 * for the current user, and would refuse it.
 */
export const useMaintenanceGate = (endpoint: string) => {
  const blocked = useMaintenanceBlocked();
  return blocked && !MAINTENANCE_EXEMPT_ENDPOINTS.includes(endpoint);
};
