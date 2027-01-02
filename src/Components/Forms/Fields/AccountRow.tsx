import React, {type ReactNode} from 'react';

import {ValueRow} from '#src/Components/Forms/Fields/ValueRow';
import {AppMenu} from '#src/Components/Menus/AppMenu';
import {SelectableMenuItem} from '#src/Components/Menus/Items/SelectableMenuItem';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {
  type AccountChoice,
  hasUnreadElsewhere,
  type PostAsValue,
  SELF_ACCOUNT,
} from '#src/Libraries/Account/PostAsAccounts';

interface AccountRowProps {
  testID: string;
  label: string;
  choices: AccountChoice[];
  value: PostAsValue;
  onSelect: (value: PostAsValue) => void;
  disabled?: boolean;
}

/**
 * A row of a `RowGroup` that picks which account to view or post as, from a menu. It renders nothing when there is
 * nothing to choose between. A bell marks the row while an account other than the picked one has something unread.
 * A long press goes straight back to the user's own account.
 */
export const AccountRow = ({testID, label, choices, value, onSelect, disabled}: AccountRowProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const picked = choices.find(choice => choice.value === value);

  const handleSelect = (newValue: PostAsValue) => {
    closeMenu();
    onSelect(newValue);
  };

  const renderMenu = (anchor: ReactNode) => (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={anchor} anchorPosition={'bottom'}>
      {choices.map(choice => (
        <SelectableMenuItem
          key={choice.value}
          testID={`${testID}-${choice.value}`}
          title={choice.label}
          leadingIcon={choice.icon}
          unreadCount={choice.unreadCount}
          selected={choice.value === value}
          onPress={() => handleSelect(choice.value)}
        />
      ))}
    </AppMenu>
  );

  if (choices.length === 0) {
    return null;
  }

  return (
    <ValueRow
      testID={testID}
      label={label}
      value={picked?.label ?? value}
      alertText={hasUnreadElsewhere(choices, value) ? 'Unread in another account' : undefined}
      disabled={disabled}
      icon={AppIcons.chevronDown}
      onPress={openMenu}
      onLongPress={() => onSelect(SELF_ACCOUNT)}
      renderValue={renderMenu}
    />
  );
};
