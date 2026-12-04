import React from 'react';
import {act, create} from 'react-test-renderer';

import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {PrivilegeProvider} from '#src/Context/Providers/PrivilegeProvider';
import {RoleProvider} from '#src/Context/Providers/RoleProvider';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {UserRoleType} from '#src/Enums/UserRoleType';

const mockSession = {isLoggedIn: true, currentAccount: {accessLevel: UserAccessLevel.twitarrteam}};
const mockWhoami: {data?: {roles: UserRoleType[]}; refetch: jest.Mock; isLoading: boolean} = {
  data: {roles: [UserRoleType.communitysupport]},
  refetch: jest.fn(),
  isLoading: false,
};

jest.mock('#src/Context/Contexts/SessionContext', () => ({useSession: () => mockSession}));
jest.mock('#src/Queries/User/UserQueries', () => ({useUserWhoamiQuery: () => mockWhoami}));

/**
 * Renders `useValue` beneath the providers and records the value of every render, so a test can
 * assert on the very first one, which is what a checkpoint screen sees on mount.
 */
const renderUnderProviders = <R,>(useValue: () => R) => {
  const results: R[] = [];
  const Probe = () => {
    results.push(useValue());
    return null;
  };
  act(() => {
    create(
      <PrivilegeProvider>
        <RoleProvider>
          <Probe />
        </RoleProvider>
      </PrivilegeProvider>,
    );
  });
  return results;
};

describe('PrivilegeProvider', () => {
  it('has the right privileges on the very first render', () => {
    const results = renderUnderProviders(usePrivilege);
    expect(results[0].hasTwitarrTeam).toBe(true);
    expect(results[0].hasModerator).toBe(true);
    expect(results[0].hasAdmin).toBe(false);
    expect(results[0].hasAnyPrivilege).toBe(true);
  });
});

describe('RoleProvider', () => {
  it('has the right roles on the very first render', () => {
    const results = renderUnderProviders(useRoles);
    expect(results[0].hasCommunitySupport).toBe(true);
    expect(results[0].hasKaraokeManager).toBe(false);
    expect(results[0].hasRole(UserRoleType.communitysupport)).toBe(true);
  });

  it('reports loading, with no roles, while whoami has no data yet', () => {
    mockWhoami.data = undefined;
    mockWhoami.isLoading = true;
    const results = renderUnderProviders(useRoles);
    expect(results[0].isLoading).toBe(true);
    expect(results[0].hasCommunitySupport).toBe(false);
  });
});
