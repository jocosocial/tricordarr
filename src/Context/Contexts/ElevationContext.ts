import {createContext, useContext} from 'react';

import type {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';

export interface ElevationContextType {
  asPrivilegedUser?: keyof typeof PrivilegedUserAccounts;
  asModerator: boolean;
  asTwitarrTeam: boolean;
  asCommunitySupport: boolean;
  becomeUser: (user: keyof typeof PrivilegedUserAccounts) => void;
  clearElevation: () => void;
  toggleModerator: () => void;
  toggleTwitarrTeam: () => void;
  toggleCommunitySupport: () => void;
}

export const ElevationContext = createContext(<ElevationContextType>{
  asPrivilegedUser: undefined,
  asModerator: false,
  asTwitarrTeam: false,
  asCommunitySupport: false,
  becomeUser: () => {},
  clearElevation: () => {},
  toggleModerator: () => {},
  toggleTwitarrTeam: () => {},
  toggleCommunitySupport: () => {},
});

export const useElevation = () => useContext(ElevationContext);
