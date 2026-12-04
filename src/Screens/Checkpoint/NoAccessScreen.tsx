import type {PropsWithChildren} from 'react';

import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {NoAccessView} from '#src/Components/Views/Static/NoAccessView';
import {useRoles} from '#src/Context/Contexts/RoleContext';

interface NoAccessScreenProps extends PropsWithChildren {
  hasAccess: boolean | (() => boolean);
  message?: string;
  testID?: string;
}

/**
 * Generic checkpoint for privilege and role gates. Renders the children when the access
 * condition holds and a "no access" view otherwise. `hasAccess` takes either a boolean the
 * caller already computed or a predicate to evaluate at render time.
 *
 * While the user's roles are still loading for the first time, an access condition that depends on
 * them cannot be judged yet, so a loading view is shown instead of a premature "no access".
 *
 * Deliberately does not include LoggedInScreen: callers compose their own checkpoint chain,
 * the same as PreRegistrationScreen and DisabledFeatureScreen.
 */
export const NoAccessScreen = ({children, hasAccess, message, testID}: NoAccessScreenProps) => {
  const {isLoading: rolesLoading} = useRoles();
  const allowed = typeof hasAccess === 'function' ? hasAccess() : hasAccess;

  if (!allowed && rolesLoading) {
    return <LoadingView />;
  }

  if (!allowed) {
    return <NoAccessView message={message} testID={testID} />;
  }
  return children;
};
