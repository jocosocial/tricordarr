import React, {type PropsWithChildren, useCallback, useMemo, useState} from 'react';

import {ElevationContext} from '#src/Context/Contexts/ElevationContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';

interface ElevationProviderProps {
  initialElevation?: keyof typeof PrivilegedUserAccounts;
}

/**
 * Provider for per-screen elevation state. This is intended to be used in a Screen
 * rather than globally in the App.tsx since elevation varies by screen context.
 */
export const ElevationProvider = ({children, initialElevation}: PropsWithChildren<ElevationProviderProps>) => {
  const [asPrivilegedUser, setAsPrivilegedUser] = useState<keyof typeof PrivilegedUserAccounts | undefined>(
    initialElevation,
  );

  const becomeUser = useCallback((user: keyof typeof PrivilegedUserAccounts) => {
    setAsPrivilegedUser(user);
  }, []);

  const clearElevation = useCallback(() => {
    setAsPrivilegedUser(undefined);
  }, []);

  const asModerator = useMemo(() => asPrivilegedUser === PrivilegedUserAccounts.moderator, [asPrivilegedUser]);
  const asTwitarrTeam = useMemo(() => asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam, [asPrivilegedUser]);
  const asCommunitySupport = useMemo(
    () => asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport,
    [asPrivilegedUser],
  );

  const toggleModerator = useCallback(() => {
    setAsPrivilegedUser(prev =>
      prev === PrivilegedUserAccounts.moderator ? undefined : PrivilegedUserAccounts.moderator,
    );
  }, []);

  const toggleTwitarrTeam = useCallback(() => {
    setAsPrivilegedUser(prev =>
      prev === PrivilegedUserAccounts.TwitarrTeam ? undefined : PrivilegedUserAccounts.TwitarrTeam,
    );
  }, []);

  const toggleCommunitySupport = useCallback(() => {
    setAsPrivilegedUser(prev =>
      prev === PrivilegedUserAccounts.CommunitySupport ? undefined : PrivilegedUserAccounts.CommunitySupport,
    );
  }, []);

  const contextValue = useMemo(
    () => ({
      asPrivilegedUser,
      asModerator,
      asTwitarrTeam,
      asCommunitySupport,
      becomeUser,
      clearElevation,
      toggleModerator,
      toggleTwitarrTeam,
      toggleCommunitySupport,
    }),
    [
      asPrivilegedUser,
      asModerator,
      asTwitarrTeam,
      asCommunitySupport,
      becomeUser,
      clearElevation,
      toggleModerator,
      toggleTwitarrTeam,
      toggleCommunitySupport,
    ],
  );

  return <ElevationContext.Provider value={contextValue}>{children}</ElevationContext.Provider>;
};
