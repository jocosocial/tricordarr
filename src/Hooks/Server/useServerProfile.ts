import {useCallback, useMemo} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {createLogger} from '#src/Libraries/Logger';
import {type ResolvedServerProfile, resolveServerProfile, type ServerProfilePatch} from '#src/Libraries/ServerProfile';

const logger = createLogger('useServerProfile.ts');

/**
 * What the current session's server reported about itself (cruise dates, time zone, ship, wifi
 * networks, canonical hostnames), with defaults filling any gap, plus a setter for the few local
 * overrides of those values. A write is a patch: it names the fields being changed and nothing
 * else is stored.
 */
export const useServerProfile = (): ResolvedServerProfile & {
  updateServerProfile: (patch: ServerProfilePatch) => void;
} => {
  const {currentSession, serverProfile, updateServerProfile: updateProfileFor} = useSession();
  const serverUrl = currentSession?.serverUrl;

  const resolved = useMemo(() => resolveServerProfile(serverProfile), [serverProfile]);

  const updateServerProfile = useCallback(
    (patch: ServerProfilePatch) => {
      if (!serverUrl) {
        logger.warn('No session, cannot update the server profile.');
        return;
      }
      updateProfileFor(serverUrl, patch).catch(error => logger.error('Failed to update server profile:', error));
    },
    [serverUrl, updateProfileFor],
  );

  return useMemo(() => ({...resolved, updateServerProfile}), [resolved, updateServerProfile]);
};
