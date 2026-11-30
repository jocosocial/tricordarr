import {createContext, useContext} from 'react';

import {UserRoleType} from '#src/Enums/UserRoleType';

export interface RoleContextType {
  roles: UserRoleType[];
  hasKaraokeManager: boolean;
  hasShutternautManager: boolean;
  hasShutternaut: boolean;
  hasKaraokeAmbassador: boolean;
  hasPerformerSelfEditor: boolean;
  hasAccountManager: boolean;
  hasHuntManager: boolean;
  hasCommunitySupport: boolean;
  hasRole: (role: UserRoleType) => boolean;
  refetch: () => Promise<void>;
}

export const RoleContext = createContext<RoleContextType>({
  roles: [],
  hasKaraokeManager: false,
  hasShutternautManager: false,
  hasShutternaut: false,
  hasKaraokeAmbassador: false,
  hasPerformerSelfEditor: false,
  hasAccountManager: false,
  hasHuntManager: false,
  hasCommunitySupport: false,
  hasRole: () => false,
  refetch: async () => {},
});

export const useRoles = () => useContext(RoleContext);
