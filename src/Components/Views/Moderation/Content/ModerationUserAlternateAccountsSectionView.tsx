import React from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {UserListItem} from '#src/Components/Lists/Items/User/UserListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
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
    <View>
      <ListSection>
        <ListSubheader>Alternate Accounts</ListSubheader>
      </ListSection>
      {accounts.length === 0 ? (
        <PaddedContentView padTop={true}>
          <Text>No alternate accounts.</Text>
        </PaddedContentView>
      ) : (
        accounts.map(account => (
          <UserListItem
            key={account.userID}
            userHeader={account}
            onPress={() => openPath(AppPaths.moderateUser(account.userID))}
          />
        ))
      )}
    </View>
  );
};
