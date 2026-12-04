import {useMemo} from 'react';

import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppConstants} from '#src/Libraries/AppConstants';

/**
 * URL of the server this session uses. Lets providers above SwiftarrQueryClientProvider read the
 * same value that it exposes.
 */
export const useServerUrl = (): string => {
  const {currentSession} = useSession();

  return useMemo(() => {
    if (!currentSession) {
      // First-launch / no session only. Not a substitute while Session is hydrating;
      // SessionProvider withholds children until load completes.
      return AppConstants.serverUrl;
    }
    return currentSession.serverUrl;
  }, [currentSession]);
};
