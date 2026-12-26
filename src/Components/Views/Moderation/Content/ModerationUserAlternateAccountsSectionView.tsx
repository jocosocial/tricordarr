import React from 'react';
import {Text} from 'react-native-paper';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface ModerationUserAlternateAccountsSectionViewProps {
  accounts: UserHeader[];
}

/**
 * Alternate-accounts section on the user moderate screen. Each row opens that account's moderate screen.
 */
export const ModerationUserAlternateAccountsSectionView = ({
  accounts,
}: ModerationUserAlternateAccountsSectionViewProps) => {
  const openPath = useOpenPath();

  return (
    <RowGroup title={'Alternate Accounts'}>
      {accounts.length === 0 ? (
        <GroupContentRow>
          <Text>No alternate accounts.</Text>
        </GroupContentRow>
      ) : (
        accounts.map(account => (
          <UserListItem
            key={account.userID}
            userHeader={account}
            onPress={() => openPath(AppPaths.moderateUser(account.userID))}
          />
        ))
      )}
    </RowGroup>
  );
};
