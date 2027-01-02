import React from 'react';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useElevation} from '#src/Context/Contexts/ElevationContext';

interface PostAsUserWarningViewProps {
  /** The account a form posts as, where the form picks it instead of the screen's elevation. */
  username?: string;
}

/**
 * Banner shown when the current user is posting as a privileged account.
 */
export const PostAsUserWarningView = ({username}: PostAsUserWarningViewProps) => {
  const {asPrivilegedUser} = useElevation();
  const postingAs = username ?? asPrivilegedUser;

  return <BaseWarningView variant={'error'} message={`Posting as ${postingAs}`} visible={!!postingAs} />;
};
