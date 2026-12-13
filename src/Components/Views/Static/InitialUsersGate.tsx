import React, {type ReactNode} from 'react';

import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {splitUserIDs} from '#src/Libraries/Users/UserIDList';
import {useUsersHeadersQuery} from '#src/Queries/Users/UsersQueries';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface InitialUsersGateProps {
  /** The `initialUserIDs` route param: user IDs joined by `joinUserIDs`. Absent means no users. */
  userIDs: string | undefined;
  /** Renders the create form once the users to prefill are loaded. */
  children: (users: UserHeader[]) => ReactNode;
}

/**
 * Resolves the users a create screen is prefilled with from their IDs, usually straight from the cache a
 * caller seeded, and holds the form until they are available. Renders at once when there are none.
 */
export const InitialUsersGate = ({userIDs, children}: InitialUsersGateProps) => {
  const ids = splitUserIDs(userIDs);
  const {data, error, refetch} = useUsersHeadersQuery(ids);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load the selected users.'}>
      {children}
    </LoadGateView>
  );
};
