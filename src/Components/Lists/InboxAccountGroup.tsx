import React from 'react';

import {PrivilegedAccountRow} from '#src/Components/Forms/Fields/PrivilegedAccountRow';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {usePrivilegedAccountChoices} from '#src/Hooks/Elevation/usePrivilegedAccountChoices';
import type {PostAsValue} from '#src/Libraries/Account/PostAsAccounts';

interface InboxAccountGroupProps {
  testID: string;
  unreadCounts: Partial<Record<PostAsValue, number>>;
}

/** Switches a list between the user's own inbox and those of their privileged accounts. Nothing for a user with none. */
export const InboxAccountGroup = ({testID, unreadCounts}: InboxAccountGroupProps) => {
  const choices = usePrivilegedAccountChoices();
  // A group with no rows would still draw its box.
  if (choices.length === 0) {
    return null;
  }
  return (
    <RowGroup>
      <PrivilegedAccountRow testID={testID} label={'Account'} unreadCounts={unreadCounts} />
    </RowGroup>
  );
};
