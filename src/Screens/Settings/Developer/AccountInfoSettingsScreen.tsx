import React, {useState} from 'react';
import {View} from 'react-native';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {AppScrollView} from '#src/Components/Views/Content/AppScrollView';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {UserAccessLevelHelpers} from '#src/Helpers/Enums/UserAccessLevelHelpers';
import {UserRoleTypeHelpers} from '#src/Helpers/Enums/UserRoleTypeHelpers';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

/**
 * Screen for displaying the user's account information.
 *
 * This used to have a dedicated button to reload roles. Which felt silly since
 * pull to refresh is a thing.
 */
export const AccountInfoSettingsScreen = () => {
  const {data: profilePublicData, refetch: refetchProfile} = useUserProfileQuery();
  const {currentAccount, currentToken, currentUserID} = useSession();
  const tokenData = currentToken;
  const {roles, refetch: refetchRoles} = useRoles();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchProfile(), refetchRoles()]);
    setRefreshing(false);
  };

  const rolesDescription = roles.length > 0 ? roles.map(role => UserRoleTypeHelpers.getLabel(role)).join(', ') : 'None';

  return (
    <AppView>
      <AppScrollView refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View>
          <ListSubheader>Profile Public Data</ListSubheader>
          <DataFieldListItem title={'UserID'} description={currentUserID ?? 'N/A'} />
          <DataFieldListItem title={'Username'} description={profilePublicData?.header.username} />
        </View>
        <View>
          <ListSubheader>Token Auth Data</ListSubheader>
          <DataFieldListItem title={'UserID'} description={tokenData?.userID} />
          <DataFieldListItem title={'Account ID'} description={currentAccount?.accountID} />
          <DataFieldListItem
            title={'Access Level'}
            description={UserAccessLevelHelpers.getLabel(currentAccount?.accessLevel)}
          />
          <DataFieldListItem title={'Token'} description={tokenData?.token} sensitive={true} />
        </View>
        <View>
          <ListSubheader>User Roles</ListSubheader>
          <DataFieldListItem title={'Roles'} description={rolesDescription} />
        </View>
      </AppScrollView>
    </AppView>
  );
};
