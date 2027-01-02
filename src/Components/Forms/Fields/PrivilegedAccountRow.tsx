import React from 'react';

import {AccountRow} from '#src/Components/Forms/Fields/AccountRow';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {usePrivilegedAccountChoices} from '#src/Hooks/Elevation/usePrivilegedAccountChoices';
import {type PostAsValue, SELF_ACCOUNT} from '#src/Libraries/Account/PostAsAccounts';

interface PrivilegedAccountRowProps {
  testID: string;
  label: string;
  /** Unread items waiting for each account. Leave it out where the row only picks an author. */
  unreadCounts?: Partial<Record<PostAsValue, number>>;
  disabled?: boolean;
}

/**
 * Picks the account the current screen queries and posts as, by changing the screen's elevation. Renders nothing for a
 * user with no privileged account.
 */
export const PrivilegedAccountRow = ({testID, label, unreadCounts, disabled}: PrivilegedAccountRowProps) => {
  const choices = usePrivilegedAccountChoices();
  const {asPrivilegedUser, becomeUser, clearElevation} = useElevation();

  const onSelect = (value: PostAsValue) => (value === SELF_ACCOUNT ? clearElevation() : becomeUser(value));

  return (
    <AccountRow
      testID={testID}
      label={label}
      choices={unreadCounts ? choices.map(choice => ({...choice, unreadCount: unreadCounts[choice.value]})) : choices}
      value={asPrivilegedUser ?? SELF_ACCOUNT}
      onSelect={onSelect}
      disabled={disabled}
    />
  );
};
