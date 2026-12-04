import {createContext, useContext} from 'react';

import type {UserRoleType} from '#src/Enums/UserRoleType';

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
  /** True while the roles are still being fetched for the first time, so they are not yet known. */
  isLoading: boolean;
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
  isLoading: false,
});

export const useRoles = () => useContext(RoleContext);
